import { AppError } from "./app-error.js";
import { ErrorKind } from "./error-kind.js";

export abstract class NotFoundError extends AppError {
  readonly kind = ErrorKind.NOT_FOUND;
}
