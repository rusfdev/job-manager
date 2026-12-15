import { ok, err, type Result } from "@job-manager/lib";
import { type CommandHandler, UniqueConstraintError } from "@job-manager/common";
import type { Email } from "@job-manager/contracts";
import type { Password, UserId } from "@job-manager/contracts/users";
import { User } from "../../domain/user.aggregate.js";
import type { UserRepository } from "../../domain/user.repository.js";
import { EmailAlreadyExistsError } from "../errors/email-already-exists.error.js";
import type { PasswordHasher } from "../ports/password-hasher.port.js";

export type CreateUserCommand = {
  email: Email;
  password: Password;
};

export type CreateUserResult = Result<UserId, EmailAlreadyExistsError>;

export class CreateUserHandler implements CommandHandler<CreateUserCommand, CreateUserResult> {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute({ email, password }: CreateUserCommand): Promise<CreateUserResult> {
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
