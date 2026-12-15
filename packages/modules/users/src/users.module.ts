import { Module, type Provider } from "@nestjs/common";
import { PasswordHasher as AuthPasswordHasher } from "@nestjs/authentication";
import { CreateUserHandler } from "./application/commands/create-user.js";
import { VerifyCredentialsHandler } from "./application/commands/verify-credentials.js";
import { PASSWORD_HASHER, type PasswordHasher } from "./application/ports/password-hasher.port.js";
import { USER_REPOSITORY, type UserRepository } from "./domain/user.repository.js";
import { DrizzleUserRepository } from "./infrastructure/persistence/drizzle-user.repository.js";

const COMMANDS: Provider[] = [
  {
    provide: CreateUserHandler,
    useFactory: (userRepository: UserRepository, passwordHasher: PasswordHasher) =>
      new CreateUserHandler(userRepository, passwordHasher),
    inject: [USER_REPOSITORY, PASSWORD_HASHER],
  },
  {
    provide: VerifyCredentialsHandler,
    useFactory: (userRepository: UserRepository, passwordHasher: PasswordHasher) =>
      new VerifyCredentialsHandler(userRepository, passwordHasher),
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
