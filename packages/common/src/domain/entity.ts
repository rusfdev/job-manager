import { generateId } from "../utils/generate-id.js";

export interface EntityProps<Id extends string = string> {
  id?: Id;
  createdAt?: Date;
  updatedAt?: Date;
}

export abstract class Entity<Id extends string = string> {
  public readonly id: Id;
  public readonly createdAt: Date;
  #updatedAt: Date;

  protected constructor(props: EntityProps<Id> = {}) {
    this.id = props.id ?? generateId();
    this.createdAt = props.createdAt ?? new Date();
    this.#updatedAt = props.updatedAt ?? this.createdAt;
  }

  get updatedAt(): Date {
    return this.#updatedAt;
  }

  protected touch(): void {
    this.#updatedAt = new Date();
  }
}
