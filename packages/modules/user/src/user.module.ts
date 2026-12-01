import { Module } from "@nestjs/common";
import { CreateUserHandler } from "./application/commands/create-user/create-user.handler.js";
import { VerifyCredentialsHandler } from "./application/commands/verify-credentials/verify-credentials.handler.js";
import { PasswordHasher } from "./application/ports/password-hasher.js";
import { UserRepository } from "./domain/user.repository.js";
import { DrizzleUserRepository } from "./infrastructure/drizzle-user.repository.js";
import { PasswordHasherAdapter } from "./infrastructure/password-hasher.adapter.js";

@Module({
  providers: [
    CreateUserHandler,
    VerifyCredentialsHandler,
    { provide: UserRepository, useClass: DrizzleUserRepository },
    { provide: PasswordHasher, useClass: PasswordHasherAdapter },
  ],
})
export class UserModule {}
