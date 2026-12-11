import { Module } from "@nestjs/common";
import { AuthenticationModule } from "@nestjs/authentication";
import { DrizzleSessionStore } from "./infrastructure/persistence/drizzle-session.store.js";
import { SessionAuth } from "./infrastructure/persistence/session-auth.provider.js";

@Module({
  imports: [
    AuthenticationModule.forRoot({
      session: {
        absoluteTtl: "14d",
        idleTtl: "3d",
      },
    }),
  ],
  providers: [DrizzleSessionStore, SessionAuth],
})
export class AuthModule {}
