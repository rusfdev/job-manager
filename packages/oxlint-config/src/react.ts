import { defineConfig } from "oxlint";

export const react = defineConfig({
  plugins: ["react", "jsx-a11y"],
  env: {
    browser: true,
    es2025: true,
  },
  rules: {
    "react/react-in-jsx-scope": "off",
    "react/rules-of-hooks": "error",
    "react/exhaustive-deps": "error",
    "import/no-unassigned-import": ["error", { allow: ["**/*.css"] }],
  },
});
