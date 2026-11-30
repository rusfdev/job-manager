import baseConfig from "@job-manager/oxlint-config/base";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [baseConfig],
  plugins: ["node"],
  rules: {
    "unicorn/no-static-only-class": "off",
    "typescript/consistent-type-imports": "off",
    "typescript/no-extraneous-class": [
      "error",
      { allowWithDecorator: true, allowStaticOnly: true },
    ],
  },
  overrides: [
    {
      files: ["**/*"],
      env: {
        es2025: true,
        node: true,
      },
    },
  ],
});
