import { Module } from "@nestjs/common";
import { UserModule } from "@job-manager/user";
import { AuthController } from "./http/auth.controller.js";
import { DrizzleSessionStore } from "./infrastructure/drizzle-session.store.js";
import { SessionAuth } from "./infrastructure/session-auth.provider.js";

@Module({
  imports: [UserModule],
  controllers: [AuthController],
  providers: [DrizzleSessionStore, SessionAuth],
})
export class AuthModule {}
