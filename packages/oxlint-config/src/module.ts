import type {
  DependenciesPolicy,
  ElementDescriptor,
  FileDescriptor,
} from "eslint-plugin-boundaries";
import { defineConfig } from "oxlint";

type FileName = "core-index" | "package-index";
type ElementName = "core" | "api" | "worker";

interface Boundary {
  pattern: string;
  elements: ElementName[];
  files: FileName[];
}

const FILES: Record<FileName, Omit<Boundary, "elements">> = {
  "core-index": { pattern: "**/src/core/index.ts", files: [] },
  "package-index": { pattern: "**/src/index.ts", files: ["core-index"] },
};

const ELEMENTS: Record<ElementName, Boundary> = {
  core: { pattern: "src/core", elements: ["core"], files: [] },
  api: { pattern: "src/api", elements: ["api"], files: ["core-index"] },
  worker: { pattern: "src/worker", elements: ["worker"], files: ["core-index"] },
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
          '"{{#if from.element.types}}{{from.element.types.[0]}}{{else}}{{from.file.categories.[0]}}{{/if}}" must not import "{{dependency.source}}". ' +
          "Allowed imports are defined in ELEMENTS and FILES in @job-manager/oxlint-config module config.",
        policies: [
          ...Object.entries(ELEMENTS).map(toElementPolicy),
          ...Object.entries(FILES).map(toFilePolicy),
        ],
      },
    ],
  },
});

function toElementDescriptor([type, { pattern }]: [string, Boundary]): ElementDescriptor {
  return { type, pattern };
}

function toFileDescriptor([category, { pattern }]: [
  string,
  Omit<Boundary, "elements">,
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

function toFilePolicy([category, { files }]: [
  string,
  Omit<Boundary, "elements">,
]): DependenciesPolicy {
  return {
    from: { file: { categories: category } },
    allow: [{ to: { file: { categories: files } } }],
  };
}
