import { base, node } from "@job-manager/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [base, node],
  env: node.env,
});
