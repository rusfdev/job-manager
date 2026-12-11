import { Module, type Provider } from "@nestjs/common";
import { PasswordHasher as ScryptPasswordHasher } from "@nestjs/authentication";
import { CreateUserCommand } from "./application/commands/create-user.command.js";
import { VerifyCredentialsCommand } from "./application/commands/verify-credentials.command.js";
import { PasswordHasher } from "./application/ports/password-hasher.port.js";
import { UserRepository } from "./domain/user/user.repository.js";
import { DrizzleUserRepository } from "./infrastructure/persistence/drizzle-user.repository.js";

const COMMANDS: Provider[] = [CreateUserCommand, VerifyCredentialsCommand];

@Module({
  providers: [
    ...COMMANDS,
    { provide: UserRepository, useClass: DrizzleUserRepository },
    { provide: PasswordHasher, useExisting: ScryptPasswordHasher },
  ],
  exports: [...COMMANDS],
})
export class UsersModule {}
