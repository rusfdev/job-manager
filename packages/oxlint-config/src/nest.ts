import type { DependenciesPolicy, ElementDescriptor } from "eslint-plugin-boundaries";
import { defineConfig } from "oxlint";

interface Layer {
  dependsOn: string[];
  packages: string[];
}

const LAYERS = {
  domain: {
    dependsOn: [],
    packages: ["lodash", "type-fest", "@job-manager/common", "@job-manager/contracts", "node:*"],
  },
  application: {
    dependsOn: ["domain"],
    packages: ["@nestjs/common", "@nestjs/cqrs"],
  },
  infrastructure: {
    dependsOn: ["domain", "application"],
    packages: ["@job-manager/database", "drizzle-orm", "@nestjs/drizzle", "@nestjs/authentication"],
  },
} as const satisfies Record<string, Layer>;

function layerElements(): ElementDescriptor[] {
  return Object.keys(LAYERS).map((type) => ({ type, pattern: `src/${type}` }));
}

function layerPolicies(): DependenciesPolicy[] {
  return Object.entries(LAYERS).map(([type, { dependsOn, packages }]) => ({
    from: { element: { type } },
    allow: [
      { to: { element: { type: [...dependsOn] } } },
      {
        to: {
          module: {
            origin: ["external", "core"],
            source: [...packages, ...dependsOn.flatMap((layer) => LAYERS[layer].packages)],
          },
        },
      },
    ],
  }));
}

export const nest = defineConfig({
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
    "boundaries/elements": layerElements(),
    "boundaries/flag-as-external": { customSourcePatterns: ["@job-manager/**"] },
    "import/resolver": { typescript: { alwaysTryTypes: true } },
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
          'Layer "{{from.element.types.[0]}}" must not import "{{dependency.source}}". ' +
          "Allowed imports are defined in LAYERS in @job-manager/oxlint-config nest config.",
        policies: layerPolicies(),
      },
    ],
  },
});
