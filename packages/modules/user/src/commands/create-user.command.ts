import { Injectable } from "@nestjs/common";
// oxlint-disable-next-line boundaries/dependencies
import { PasswordHasher } from "@nestjs/authentication";
import { ok, err, type Command, type Result, UniqueConstraintError } from "@job-manager/common";
import type { Email, Password, UserId } from "@job-manager/contracts";
import { EmailAlreadyExistsError } from "../domain//errors/email-already-exists.error.js";
import { User } from "../domain/user.aggregate.js";
import { UserRepository } from "../domain/user.repository.js";

export type CreateUserCommandParams = {
  email: Email;
  password: Password;
};

export type CreateUserCommandResult = Result<UserId, EmailAlreadyExistsError>;

@Injectable()
export class CreateUserCommand implements Command<
  CreateUserCommandParams,
  CreateUserCommandResult
> {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute({ email, password }: CreateUserCommandParams): Promise<CreateUserCommandResult> {
    const exists = await this.userRepository.existsByEmail(email);
    if (exists) return err(new EmailAlreadyExistsError());

    const user = User.create({
      email,
      passwordHash: await this.passwordHasher.hash(password),
    });

    try {
      await this.userRepository.save(user);
    } catch (e) {
      if (e instanceof UniqueConstraintError) {
        return err(new EmailAlreadyExistsError());
      }
      throw e;
    }

    return ok(user.id);
  }
}
