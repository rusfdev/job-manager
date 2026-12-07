import { Module } from "@nestjs/common";
import { AuthenticationModule } from "@nestjs/authentication";
import { UserModule } from "@job-manager/user";
import { DrizzleSessionStore } from "../persistence/drizzle-session.store.js";
import { AuthController } from "./controllers/auth.controller.js";
import { SessionAuth } from "./providers/session-auth.provider.js";

@Module({
  imports: [
    AuthenticationModule.forRoot({
      session: {
        absoluteTtl: "14d",
        idleTtl: "3d",
      },
    }),
    UserModule,
  ],
  controllers: [AuthController],
  providers: [DrizzleSessionStore, SessionAuth],
})
export class AuthApiModule {}
