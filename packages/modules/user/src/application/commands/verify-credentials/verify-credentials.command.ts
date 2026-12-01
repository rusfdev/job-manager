import { Command } from "@nestjs/cqrs";
import type { Result } from "@job-manager/common";
import type { Email } from "@job-manager/contracts";
import type { UserId } from "@job-manager/contracts/auth";
import type { InvalidCredentialsError } from "../../../domain/errors/invalid-credentials.error.js";

export class VerifyCredentialsCommand extends Command<Result<UserId, InvalidCredentialsError>> {
  constructor(
    readonly email: Email,
    readonly password: string,
  ) {
    super();
  }
}
