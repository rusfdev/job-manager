import { defineConfig } from "oxfmt";

export default defineConfig({
  quoteProps: "consistent",
  ignorePatterns: ["packages/database/drizzle/**", ".claude/**"],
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
        elementNamePattern: ["@job-manager/lib"],
      },
      {
        groupName: "job-manager-common",
        elementNamePattern: ["@job-manager/common"],
      },
      {
        groupName: "job-manager-contracts",
        elementNamePattern: ["@job-manager/contracts", "@job-manager/contracts/**"],
      },
      {
        groupName: "job-manager-database",
        elementNamePattern: ["@job-manager/database", "@job-manager/database/**"],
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
        groupName: "job-manager-feeds",
        elementNamePattern: ["@job-manager/feeds", "@job-manager/feeds/**"],
      },
      {
        groupName: "job-manager-jobs",
        elementNamePattern: ["@job-manager/jobs", "@job-manager/jobs/**"],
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
      "job-manager-contracts",
      "job-manager-database",
      "job-manager-platform",
      "job-manager-auth",
      "job-manager-users",
      "job-manager-feeds",
      "job-manager-jobs",
      ["parent", "sibling", "index"],
      "style",
      "unknown",
    ],
  },
});
