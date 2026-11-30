import nestjsConfig from "@job-manager/oxlint-config/nestjs";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [nestjsConfig],
});
