import { AppError } from "./app-error.js";
import { ErrorKind } from "./error-kind.js";

export abstract class ConflictError extends AppError {
  readonly kind = ErrorKind.CONFLICT;
}
