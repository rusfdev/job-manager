import { Injectable } from "@nestjs/common";
import { err, ok, type Result } from "@job-manager/lib";
import type { Command } from "@job-manager/common";
import type { Email } from "@job-manager/contracts";
import type { UserId } from "@job-manager/contracts/users";
import { UserRepository } from "../../domain/user/user.repository.js";
import { InvalidCredentialsError } from "../errors/invalid-credentials.error.js";
import { PasswordHasher } from "../ports/password-hasher.port.js";

export type VerifyCredentialsCommandParams = {
  email: Email;
  password: string;
};

export type VerifyCredentialsCommandResult = Result<UserId, InvalidCredentialsError>;

@Injectable()
export class VerifyCredentialsCommand implements Command<
  VerifyCredentialsCommandParams,
  VerifyCredentialsCommandResult
> {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute({ email, password }: VerifyCredentialsCommandParams) {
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
