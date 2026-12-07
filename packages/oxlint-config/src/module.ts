import type {
  DependenciesPolicy,
  ElementDescriptor,
  FileDescriptor,
} from "eslint-plugin-boundaries";
import { defineConfig } from "oxlint";

type FileName = "core-module";
type ElementName = "domain" | "commands" | "queries" | "persistence" | "api";

interface Layer {
  pattern: string;
  files: FileName[];
  elements: ElementName[];
  packages: string[];
}

const BASE_PACKAGES: Layer["packages"] = [
  "node:*",
  "lodash",
  "type-fest",
  "@job-manager/common",
  "@job-manager/contracts",
];

const DATABASE_PACKAGES: Layer["packages"] = [
  "drizzle-orm",
  "@nestjs/drizzle",
  "@job-manager/database",
];

const FILES: Record<FileName, Layer> = {
  "core-module": {
    pattern: "**/src/*.module.ts",
    elements: ["domain", "commands", "queries", "persistence"],
    files: [],
    packages: [...BASE_PACKAGES, "@nestjs/common"],
  },
};

const ELEMENTS: Record<ElementName, Layer> = {
  domain: {
    pattern: "src/domain",
    files: [],
    elements: [],
    packages: BASE_PACKAGES,
  },
  commands: {
    pattern: "src/commands",
    files: [],
    elements: ["domain"],
    packages: [
      ...BASE_PACKAGES,
      "@nestjs/common",
      "@nestjs/authentication",
      "@job-manager/platform",
    ],
  },
  queries: {
    pattern: "src/queries",
    files: [],
    elements: ["domain"],
    packages: [...BASE_PACKAGES, ...DATABASE_PACKAGES, "@nestjs/common", "@job-manager/platform"],
  },
  persistence: {
    pattern: "src/persistence",
    files: [],
    elements: ["domain"],
    packages: [...BASE_PACKAGES, ...DATABASE_PACKAGES, "@nestjs/common", "@nestjs/authentication"],
  },
  api: {
    pattern: "src/api",
    files: ["core-module"],
    elements: ["domain", "commands", "queries", "persistence"],
    packages: ["**"],
  },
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
    "boundaries/ignore": ["**/*.spec.ts"],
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
          '"{{from.element.types.[0]}}{{from.file.categories.[0]}}" must not import "{{dependency.source}}". ' +
          "Allowed imports are defined in ELEMENTS and FILES in @job-manager/oxlint-config module config.",
        policies: [
          ...Object.entries(ELEMENTS).map(toElementPolicy),
          ...Object.entries(FILES).map(toFilePolicy),
        ],
      },
    ],
  },
  overrides: [
    {
      files: [`${ELEMENTS.domain.pattern}/**/*.ts`],
      rules: {
        "typescript/consistent-type-imports": "error",
      },
    },
  ],
});

function toElementDescriptor([type, { pattern }]: [string, Layer]): ElementDescriptor {
  return { type, pattern };
}

function toFileDescriptor([category, { pattern }]: [string, Layer]): FileDescriptor {
  return { category, pattern };
}

function toElementPolicy([type, layer]: [string, Layer]): DependenciesPolicy {
  return {
    from: { element: { type } },
    allow: allowedImports(layer),
  };
}

function toFilePolicy([category, layer]: [string, Layer]): DependenciesPolicy {
  return {
    from: { file: { categories: category } },
    allow: allowedImports(layer),
  };
}

function allowedImports({
  elements,
  files,
  packages,
}: Layer): NonNullable<DependenciesPolicy["allow"]> {
  return [
    { to: { element: { type: elements } } },
    { to: { file: { categories: files } } },
    { to: { module: { origin: ["external", "core"], source: packages } } },
  ];
}
