import { base, module } from "@job-manager/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [base, module],
  settings: module.settings,
  env: module.env,
});
