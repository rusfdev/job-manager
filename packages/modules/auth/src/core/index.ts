import { Module } from "@nestjs/common";
import { AuthenticationModule } from "@nestjs/authentication";
import { CreateUserHandler } from "./commands/create-user.js";
import { VerifyCredentialsHandler } from "./commands/verify-credentials.js";
import { SessionStore } from "./persistence/session-store.js";
import { SessionAuth } from "./providers/session-auth.js";
import { GetUserHandler } from "./queries/get-user.js";

export { CreateUserHandler } from "./commands/create-user.js";
export { VerifyCredentialsHandler } from "./commands/verify-credentials.js";
export { GetUserHandler } from "./queries/get-user.js";

const COMMANDS = [CreateUserHandler, VerifyCredentialsHandler];

const QUERIES = [GetUserHandler];

@Module({
  imports: [
    AuthenticationModule.forRoot({
      session: {
        absoluteTtl: "14d",
        idleTtl: "3d",
      },
    }),
  ],
  providers: [SessionStore, SessionAuth, ...COMMANDS, ...QUERIES],
  exports: [...COMMANDS, ...QUERIES],
})
export class AuthCoreModule {}
