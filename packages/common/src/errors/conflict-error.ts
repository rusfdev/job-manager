import { AppError } from "./app-error.js";

export abstract class ConflictError extends AppError {
  readonly kind = "conflict";
}
