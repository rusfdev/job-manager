import { Module, type Provider } from "@nestjs/common";
import { PasswordHasher as AuthPasswordHasher } from "@nestjs/authentication";
import { CreateUserCommand } from "./application/commands/create-user.command.js";
import { VerifyCredentialsCommand } from "./application/commands/verify-credentials.command.js";
import { PASSWORD_HASHER, type PasswordHasher } from "./application/ports/password-hasher.port.js";
import { USER_REPOSITORY, type UserRepository } from "./domain/user.repository.js";
import { DrizzleUserRepository } from "./infrastructure/persistence/drizzle-user.repository.js";

const COMMANDS: Provider[] = [
  {
    provide: CreateUserCommand,
    useFactory: (userRepository: UserRepository, passwordHasher: PasswordHasher) =>
      new CreateUserCommand(userRepository, passwordHasher),
    inject: [USER_REPOSITORY, PASSWORD_HASHER],
  },
  {
    provide: VerifyCredentialsCommand,
    useFactory: (userRepository: UserRepository, passwordHasher: PasswordHasher) =>
      new VerifyCredentialsCommand(userRepository, passwordHasher),
    inject: [USER_REPOSITORY, PASSWORD_HASHER],
  },
];

@Module({
  providers: [
    ...COMMANDS,
    { provide: USER_REPOSITORY, useClass: DrizzleUserRepository },
    {
      provide: PASSWORD_HASHER,
      useFactory: (hasher: AuthPasswordHasher): PasswordHasher => hasher,
      inject: [AuthPasswordHasher],
    },
  ],
  exports: [...COMMANDS],
})
export class UsersModule {}
