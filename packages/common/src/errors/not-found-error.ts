import { AppError } from "./app-error.js";

export abstract class NotFoundError extends AppError {
  readonly kind = "not_found";
}
