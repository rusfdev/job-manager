export class UniqueConstraintError extends Error {
  constructor(options?: ErrorOptions) {
    super("Unique constraint violated", options);
  }
}
