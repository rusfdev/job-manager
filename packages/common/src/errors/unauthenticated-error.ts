import { AppError } from "./app-error.js";

export abstract class UnauthenticatedError extends AppError {
  readonly kind = "unauthenticated";
}
