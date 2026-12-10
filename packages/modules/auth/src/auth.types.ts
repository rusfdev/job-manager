import type { Principal } from "@job-manager/kernel";

declare module "@nestjs/authentication" {
  interface AuthenticationTypes {
    user: Principal;
    sessionExtra: {
      principal: Principal;
    };
  }
}
