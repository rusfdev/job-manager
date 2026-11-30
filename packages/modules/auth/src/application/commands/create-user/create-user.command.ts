import { Command } from "@nestjs/cqrs";
import type { Result } from "@job-manager/common";
import type { Email } from "@job-manager/contracts";
import type { Password, UserId } from "@job-manager/contracts/auth";
import type { EmailAlreadyExistsError } from "../../../domain/errors/email-already-exists.error.js";

export class CreateUserCommand extends Command<Result<UserId, EmailAlreadyExistsError>> {
  constructor(
    readonly email: Email,
    readonly password: Password,
  ) {
    super();
  }
}
