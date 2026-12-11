import { Injectable } from "@nestjs/common";
import { ok, err, type Result } from "@job-manager/utils";
import {
  type Command,
  type Email,
  type Password,
  type UserId,
  UniqueConstraintError,
} from "@job-manager/kernel";
import { User } from "../../domain/user/user.aggregate.js";
import { UserRepository } from "../../domain/user/user.repository.js";
import { EmailAlreadyExistsError } from "../errors/email-already-exists.error.js";
import { PasswordHasher } from "../ports/password-hasher.port.js";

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
