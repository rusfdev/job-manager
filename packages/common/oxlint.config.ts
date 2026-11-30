import nestjsConfig from "@repo/oxlint-config/nestjs";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [nestjsConfig],
});
