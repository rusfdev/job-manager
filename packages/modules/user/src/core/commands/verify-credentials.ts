import { Injectable } from "@nestjs/common";
import { PasswordHasher } from "@nestjs/authentication";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type { Email, UserId } from "@job-manager/contract";
import { InvalidCredentialsError } from "../errors/invalid-credentials-error.js";
import { UserRepository } from "../repositories/user-repository.js";

export type VerifyCredentialsCommand = {
  email: Email;
  password: string;
};

export type VerifyCredentialsResult = Result<UserId, InvalidCredentialsError>;

@Injectable()
export class VerifyCredentialsHandler implements CommandHandler<
  VerifyCredentialsCommand,
  VerifyCredentialsResult
> {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute({ email, password }: VerifyCredentialsCommand) {
    const user = await this.userRepository.findByEmail(email);
    const isValid = await this.passwordHasher.verify(password, user?.passwordHash);

    if (!user || !isValid) {
      return err(new InvalidCredentialsError());
    }

    if (this.passwordHasher.needsRehash(user.passwordHash)) {
      const passwordHash = await this.passwordHasher.hash(password);
      user.changePasswordHash(passwordHash);
      await this.userRepository.save(user);
    }

    return ok(user.id);
  }
}
