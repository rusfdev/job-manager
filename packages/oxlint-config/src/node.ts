import { defineConfig } from "oxlint";

export const node = defineConfig({
  plugins: ["node"],
  env: {
    es2025: true,
    node: true,
  },
});
