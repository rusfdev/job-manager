import { BaseError } from "@job-manager/common";
import type { UserId } from "@job-manager/contract";

export class UserNotFoundError extends BaseError {
  readonly code = "USER_NOT_FOUND";

  constructor(
    readonly userId: UserId,
    options?: ErrorOptions,
  ) {
    super(`User not found: ${userId}`, options);
  }
}
