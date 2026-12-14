import { AppError } from "./app-error.js";

export abstract class InternalError extends AppError {
  readonly kind = "internal";
}
