import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: ["@job-manager/testing/global-setup"],
    include: ["src/**/*.spec.ts"],
  },
});
