import { base, moduleOld } from "@job-manager/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [base, moduleOld],
  settings: moduleOld.settings,
  env: moduleOld.env,
});
