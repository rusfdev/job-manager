import type { AggregateRoot } from "./aggregate-root.js";

export abstract class Repository<T extends AggregateRoot> {
  abstract findById(id: T["id"]): Promise<T | null>;
  abstract save(aggregate: T): Promise<void>;
}
