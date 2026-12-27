import { defineConfig } from "oxlint";

export const base = defineConfig({
  env: {
    es2025: true,
  },
  plugins: ["eslint", "typescript", "unicorn", "oxc", "import", "promise"],
  categories: {
    correctness: "error",
    suspicious: "error",
    perf: "error",
    nursery: "error",
    pedantic: "error",
  },
  rules: {
    "no-var": "error",
    "eqeqeq": "error",
    "prefer-const": "error",
    "import/no-cycle": ["error", { maxDepth: 5 }],
    "import/no-duplicates": "error",
    "import/max-dependencies": ["error", { max: 20 }],
    "typescript/consistent-type-imports": "error",
    "typescript/no-non-null-assertion": "error",
    "max-lines-per-function": ["error", { max: 100 }],
    "max-classes-per-file": "off",
    "no-undef": "off",
    "import/export": "off",
    "no-redeclare": "off",
  },
  overrides: [
    {
      files: ["**/*.spec.ts", "**/*.e2e-spec.ts"],
      rules: {
        "max-lines-per-function": "off",
      },
    },
  ],
});
