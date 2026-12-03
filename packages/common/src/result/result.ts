import type { AppError } from "../errors/index.js";

export type Ok<T> = {
  readonly isOk: true;
  readonly value: T;
};

export type Err<E extends AppError> = {
  readonly isOk: false;
  readonly error: E;
};

export type Result<T, E extends AppError = never> = Ok<T> | Err<E>;

export function ok(): Ok<void>;
export function ok<T>(value: T): Ok<T>;
export function ok<T>(value?: T): Ok<T | void> {
  return { isOk: true, value };
}

export function err<E extends AppError>(error: E): Err<E> {
  return { isOk: false, error };
}

export function unwrap<T, E extends AppError>(result: Result<T, E>): T {
  if (!result.isOk) throw result.error;
  return result.value;
}
