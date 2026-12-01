import { CommandHandler, type ICommandHandler } from "@nestjs/cqrs";
import { err, ok } from "@job-manager/common";
import { InvalidCredentialsError } from "../../../domain/errors/invalid-credentials.error.js";
import { UserRepository } from "../../../domain/user.repository.js";
import { PasswordHasher } from "../../ports/password-hasher.js";
import { VerifyCredentialsCommand } from "./verify-credentials.command.js";

@CommandHandler(VerifyCredentialsCommand)
export class VerifyCredentialsHandler implements ICommandHandler<VerifyCredentialsCommand> {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute({ email, password }: VerifyCredentialsCommand) {
    const user = await this.userRepo.findByEmail(email);
    const isValid = await this.passwordHasher.verify(password, user?.passwordHash);

    if (!user || !isValid) {
      return err(new InvalidCredentialsError());
    }

    if (this.passwordHasher.needsRehash(user.passwordHash)) {
      const passwordHash = await this.passwordHasher.hash(password);
      user.changePasswordHash(passwordHash);
      await this.userRepo.save(user);
    }

    return ok(user.id);
  }
}
