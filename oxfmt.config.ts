import { defineConfig } from "oxfmt";

export default defineConfig({
  quoteProps: "consistent",
  ignorePatterns: ["packages/database/drizzle/**", ".claude/**", "**/storybook-static/**"],
  sortImports: {
    newlinesBetween: false,
    customGroups: [
      {
        groupName: "nestjs-common",
        elementNamePattern: ["@nestjs/common", "@nestjs/common/**"],
      },
      {
        groupName: "nestjs-core",
        elementNamePattern: ["@nestjs/core", "@nestjs/core/**"],
      },
      {
        groupName: "nestjs",
        elementNamePattern: ["@nestjs/*", "@nestjs/*/**"],
      },
      {
        groupName: "job-manager-lib",
        elementNamePattern: ["@job-manager/lib/**"],
      },
      {
        groupName: "job-manager-common",
        elementNamePattern: ["@job-manager/common"],
      },
      {
        groupName: "job-manager-contract",
        elementNamePattern: ["@job-manager/contract"],
      },
      {
        groupName: "job-manager-database",
        elementNamePattern: ["@job-manager/database", "@job-manager/database/**"],
      },
      {
        groupName: "job-manager-testing",
        elementNamePattern: ["@job-manager/testing", "@job-manager/testing/**"],
      },
      {
        groupName: "job-manager-auth",
        elementNamePattern: ["@job-manager/auth", "@job-manager/auth/**"],
      },
      {
        groupName: "job-manager-feed",
        elementNamePattern: ["@job-manager/feed", "@job-manager/feed/**"],
      },
      {
        groupName: "job-manager-vacancy",
        elementNamePattern: ["@job-manager/vacancy", "@job-manager/vacancy/**"],
      },
      {
        groupName: "job-manager-ui",
        elementNamePattern: ["@job-manager/ui", "@job-manager/ui/**"],
      },
    ],
    groups: [
      "builtin",
      "nestjs-common",
      "nestjs-core",
      "nestjs",
      "external",
      "job-manager-lib",
      "job-manager-common",
      "job-manager-contract",
      "job-manager-database",
      "job-manager-testing",
      "job-manager-auth",
      "job-manager-feed",
      "job-manager-vacancy",
      "job-manager-ui",
      ["parent", "sibling", "index"],
      "style",
      "unknown",
    ],
  },
});
