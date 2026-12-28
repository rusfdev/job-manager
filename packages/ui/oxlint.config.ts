import { base, react } from "@job-manager/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [base, react],
  env: react.env,
});
