import { AppError } from "./app-error.js";

export abstract class ForbiddenError extends AppError {
  readonly kind = "forbidden";
}
