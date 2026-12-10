import type { Actor } from "@job-manager/kernel";

declare module "@nestjs/authentication" {
  interface AuthenticationTypes {
    user: Actor;
    sessionExtra: {
      actor: Actor;
    };
  }
}
