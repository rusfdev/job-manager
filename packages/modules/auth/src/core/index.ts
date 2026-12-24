import { Module } from "@nestjs/common";
import { AuthenticationModule } from "@nestjs/authentication";
import { SessionAuth } from "./providers/session-auth.js";
import { SessionRepository } from "./repositories/session-repository.js";

@Module({
  imports: [
    AuthenticationModule.forRoot({
      session: {
        absoluteTtl: "14d",
        idleTtl: "3d",
      },
    }),
  ],
  providers: [SessionRepository, SessionAuth],
})
export class AuthCoreModule {}
