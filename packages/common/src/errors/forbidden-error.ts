import { AppError } from "./app-error.js";
import { ErrorKind } from "./error-kind.js";

export abstract class ForbiddenError extends AppError {
  readonly kind = ErrorKind.FORBIDDEN;
}
