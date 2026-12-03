import { AppError } from "./app-error.js";
import { ErrorKind } from "./error-kind.js";

export abstract class UnauthenticatedError extends AppError {
  readonly kind = ErrorKind.UNAUTHENTICATED;
}
