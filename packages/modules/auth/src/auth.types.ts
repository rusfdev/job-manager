import type { Principal } from "@job-manager/contracts";

declare module "@nestjs/authentication" {
  interface AuthenticationTypes {
    user: Principal;
    sessionExtra: {
      principal: Principal;
    };
  }
}
