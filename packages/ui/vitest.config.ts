import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig, type TestProjectInlineConfiguration } from "vitest/config";

function storybookProject(colorScheme: "light" | "dark"): TestProjectInlineConfiguration {
  return {
    extends: true,
    plugins: [storybookTest({ configDir: ".storybook" })],
    test: {
      name: `storybook-${colorScheme}`,
      browser: {
        enabled: true,
        headless: true,
        provider: playwright({ contextOptions: { colorScheme } }),
        instances: [{ browser: "chromium" }],
      },
    },
  };
}

export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: ["src/**/*.spec.ts"],
        },
      },
      storybookProject("light"),
      storybookProject("dark"),
    ],
  },
});
