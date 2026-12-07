import { defineConfig } from "oxlint";

export const nest = defineConfig({
  plugins: ["node"],
  env: {
    es2025: true,
    node: true,
  },
  settings: {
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
  },
});
