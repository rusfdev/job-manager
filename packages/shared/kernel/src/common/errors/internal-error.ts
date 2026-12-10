import { AppError } from "./app-error.js";
import { ErrorKind } from "./error-kind.js";

export abstract class InternalError extends AppError {
  readonly kind = ErrorKind.INTERNAL;
}
