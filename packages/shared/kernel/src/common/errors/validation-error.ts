import { AppError } from "./app-error.js";
import { ErrorKind } from "./error-kind.js";

export abstract class ValidationError extends AppError {
  readonly kind = ErrorKind.VALIDATION;
}
