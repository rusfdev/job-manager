import { Module } from "@nestjs/common";
import { CreateUserHandler } from "./commands/create-user.js";
import { VerifyCredentialsHandler } from "./commands/verify-credentials.js";
import { GetUserHandler } from "./queries/get-user.js";
import { UserRepository } from "./repositories/user-repository.js";

export {
  type CreateUserCommand,
  CreateUserHandler,
  type CreateUserResult,
} from "./commands/create-user.js";
export {
  type VerifyCredentialsCommand,
  VerifyCredentialsHandler,
  type VerifyCredentialsResult,
} from "./commands/verify-credentials.js";
export { GetUserHandler } from "./queries/get-user.js";

const COMMANDS = [CreateUserHandler, VerifyCredentialsHandler];

const QUERIES = [GetUserHandler];

@Module({
  providers: [UserRepository, ...COMMANDS, ...QUERIES],
  exports: [...COMMANDS, ...QUERIES],
})
export class UserCoreModule {}
