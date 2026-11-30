import nestjsConfig from "@job-manager/oxlint-config/nestjs";
import type { DependenciesPolicy, ElementDescriptor } from "eslint-plugin-boundaries";
import { defineConfig } from "oxlint";

interface Layer {
  pattern: string;
  dependsOn: string[];
  packages: string[];
}

const LAYERS = {
  domain: {
    pattern: "src/domain",
    dependsOn: [],
    packages: ["lodash", "type-fest", "@job-manager/common", "@job-manager/contracts", "node:*"],
  },
  application: {
    pattern: "src/application",
    dependsOn: ["domain"],
    packages: ["@nestjs/common", "@nestjs/cqrs"],
  },
  infrastructure: {
    pattern: "src/infrastructure",
    dependsOn: ["domain", "application"],
    packages: ["@job-manager/database", "drizzle-orm", "@nestjs/drizzle", "@nestjs/authentication"],
  },
} as const satisfies Record<string, Layer>;

function layerElements(): ElementDescriptor[] {
  return Object.entries(LAYERS).map(([type, { pattern }]) => ({ type, pattern }));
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

function resolvePackage(name: string): string {
  return decodeURIComponent(new URL(import.meta.resolve(name)).pathname);
}

export default defineConfig({
  extends: [nestjsConfig],
  jsPlugins: [resolvePackage("eslint-plugin-boundaries")],
  settings: {
    "boundaries/elements": layerElements(),
    "boundaries/ignore": ["**/*.spec.ts"],
    "boundaries/flag-as-external": { customSourcePatterns: ["@job-manager/**"] },
    "import/resolver": { [resolvePackage("eslint-import-resolver-typescript")]: {} },
  },
  rules: {
    "boundaries/dependencies": [
      "error",
      {
        default: "disallow",
        checkAllOrigins: true,
        checkUnknownLocals: true,
        message:
          'Layer "{{from.element.types.[0]}}" must not import "{{dependency.source}}". ' +
          "Allowed imports are defined in LAYERS in @job-manager/oxlint-config/nestjs-module.",
        policies: layerPolicies(),
      },
    ],
  },
});
