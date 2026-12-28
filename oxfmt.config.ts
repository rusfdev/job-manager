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
        groupName: "job-manager-utils",
        elementNamePattern: ["@job-manager/utils"],
      },
      {
        groupName: "job-manager-kernel",
        elementNamePattern: ["@job-manager/kernel"],
      },
      {
        groupName: "job-manager-contracts",
        elementNamePattern: ["@job-manager/contracts"],
      },
      {
        groupName: "job-manager-database",
        elementNamePattern: ["@job-manager/database"],
      },
      {
        groupName: "job-manager-platform",
        elementNamePattern: ["@job-manager/platform"],
      },
      {
        groupName: "job-manager-auth",
        elementNamePattern: ["@job-manager/auth", "@job-manager/auth/**"],
      },
      {
        groupName: "job-manager-users",
        elementNamePattern: ["@job-manager/users", "@job-manager/users/**"],
      },
      {
        groupName: "job-manager-jobs",
        elementNamePattern: ["@job-manager/jobs", "@job-manager/jobs/**"],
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
      "job-manager-utils",
      "job-manager-kernel",
      "job-manager-contracts",
      "job-manager-database",
      "job-manager-platform",
      "job-manager-auth",
      "job-manager-users",
      "job-manager-jobs",
      "job-manager-ui",
      ["parent", "sibling", "index"],
      "style",
      "unknown",
    ],
  },
});
