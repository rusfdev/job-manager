import { base } from "@job-manager/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [base],
  env: base.env,
});
