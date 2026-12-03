import { base, nest } from "@job-manager/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [base, nest],
  settings: nest.settings,
  env: nest.env,
});
