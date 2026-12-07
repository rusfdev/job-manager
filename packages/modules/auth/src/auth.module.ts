import { Module } from "@nestjs/common";
import { UserModule } from "@job-manager/user";
import { DrizzleSessionStore } from "./persistence/drizzle-session.store.js";
import { SessionAuth } from "./providers/session-auth.provider.js";

@Module({
  imports: [UserModule],
  providers: [DrizzleSessionStore, SessionAuth],
  exports: [UserModule],
})
export class AuthModule {}
