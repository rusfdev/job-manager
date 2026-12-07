import { Module } from "@nestjs/common";
import { CreateUserCommand } from "./commands/create-user.command.js";
import { VerifyCredentialsCommand } from "./commands/verify-credentials.command.js";
import { UserRepository } from "./domain/user.repository.js";
import { DrizzleUserRepository } from "./persistence/drizzle-user.repository.js";

@Module({
  providers: [
    CreateUserCommand,
    VerifyCredentialsCommand,
    {
      provide: UserRepository,
      useClass: DrizzleUserRepository,
    },
  ],
  exports: [CreateUserCommand, VerifyCredentialsCommand],
})
export class UserModule {}
