import { Module } from "@nestjs/common";
import { AuthenticationModule } from "@nestjs/authentication";
import { SessionStore } from "./persistence/session-store.js";
import { SessionAuth } from "./providers/session-auth.js";

@Module({
  imports: [
    AuthenticationModule.forRoot({
      session: {
        absoluteTtl: "14d",
        idleTtl: "3d",
      },
    }),
  ],
  providers: [SessionStore, SessionAuth],
})
export class AuthCoreModule {}
