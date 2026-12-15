import { err, ok, type Result } from "@job-manager/lib";
import type { CommandHandler } from "@job-manager/common";
import type { Email } from "@job-manager/contracts";
import type { UserId } from "@job-manager/contracts/users";
import type { UserRepository } from "../../domain/user.repository.js";
import { InvalidCredentialsError } from "../errors/invalid-credentials.error.js";
import type { PasswordHasher } from "../ports/password-hasher.port.js";

export type VerifyCredentialsCommand = {
  email: Email;
  password: string;
};

export type VerifyCredentialsResult = Result<UserId, InvalidCredentialsError>;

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
