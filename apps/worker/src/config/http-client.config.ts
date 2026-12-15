import { registerAs } from "@nestjs/config";
import type { HttpClientModuleFactoryOptions } from "@nestjs/http-client";

export const httpClientConfig = registerAs<HttpClientModuleFactoryOptions>("httpClient", () => ({
  timeout: 10_000,
  headers: { "User-Agent": "job-manager/1.0" },
}));
