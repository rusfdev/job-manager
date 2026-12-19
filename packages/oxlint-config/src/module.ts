import type {
  DependenciesPolicy,
  ElementDescriptor,
  FileDescriptor,
} from "eslint-plugin-boundaries";
import { defineConfig } from "oxlint";

type FileName = "core-index";
type ElementName = "core" | "api" | "worker" | "mcp";

interface Boundary {
  pattern: string;
  elements: ElementName[];
  files: FileName[];
}

const FILES: Record<FileName, Pick<Boundary, "pattern">> = {
  "core-index": { pattern: "**/src/core/index.ts" },
};

const ELEMENTS: Record<ElementName, Boundary> = {
  core: { pattern: "src/core", elements: ["core"], files: [] },
  api: { pattern: "src/api", elements: ["api"], files: ["core-index"] },
  worker: { pattern: "src/worker", elements: ["worker"], files: ["core-index"] },
  mcp: { pattern: "src/mcp", elements: ["mcp"], files: ["core-index"] },
};

export const module = defineConfig({
  plugins: ["node"],
  env: {
    es2025: true,
    node: true,
  },
  jsPlugins: [
    {
      name: "boundaries",
      specifier: import.meta.resolve("eslint-plugin-boundaries"),
    },
  ],
  settings: {
    "boundaries/include": ["**/src/**/*.ts"],
    "boundaries/ignore": ["**/*.spec.ts", "**/__tests__/**"],
    "boundaries/elements": Object.entries(ELEMENTS).map(toElementDescriptor),
    "boundaries/files": Object.entries(FILES).map(toFileDescriptor),
    "boundaries/flag-as-external": {
      customSourcePatterns: ["@job-manager/**"],
    },
    "import/resolver": {
      typescript: { alwaysTryTypes: true },
    },
  },
  rules: {
    "unicorn/no-static-only-class": "off",
    "typescript/consistent-type-imports": "off",
    "typescript/no-extraneous-class": [
      "error",
      { allowWithDecorator: true, allowStaticOnly: true },
    ],
    "boundaries/dependencies": [
      "error",
      {
        default: "disallow",
        checkAllOrigins: true,
        checkUnknownLocals: true,
        message:
          '"{{from.element.types.[0]}}" must not import "{{dependency.source}}". ' +
          "Allowed imports are defined in ELEMENTS in @job-manager/oxlint-config module config.",
        policies: Object.entries(ELEMENTS).map(toElementPolicy),
      },
    ],
  },
});

function toElementDescriptor([type, { pattern }]: [string, Boundary]): ElementDescriptor {
  return { type, pattern };
}

function toFileDescriptor([category, { pattern }]: [
  string,
  Pick<Boundary, "pattern">,
]): FileDescriptor {
  return { category, pattern };
}

function toElementPolicy([type, { elements, files }]: [string, Boundary]): DependenciesPolicy {
  return {
    from: { element: { type } },
    allow: [
      { to: { element: { type: elements } } },
      { to: { file: { categories: files } } },
      { to: { module: { origin: ["external", "core"], source: ["**"] } } },
    ],
  };
}
