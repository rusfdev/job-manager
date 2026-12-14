import { AppError } from "./app-error.js";

export abstract class ValidationError extends AppError {
  readonly kind = "validation";
}
