import { AggregateRoot as CqrsAggregateRoot } from "@nestjs/cqrs";
import { generateId } from "../utils/generate-id.js";

export interface AggregateRootProps<Id extends string = string> {
  id?: Id;
  createdAt?: Date;
  updatedAt?: Date;
  version?: number;
}

export abstract class AggregateRoot<Id extends string = string> extends CqrsAggregateRoot {
  public readonly id: Id;
  public readonly createdAt: Date;
  #updatedAt: Date;
  #version: number;

  protected constructor(props: AggregateRootProps<Id> = {}) {
    super();
    this.id = props.id ?? generateId();
    this.createdAt = props.createdAt ?? new Date();
    this.#updatedAt = props.updatedAt ?? this.createdAt;
    this.#version = props.version ?? 0;
  }

  get updatedAt(): Date {
    return this.#updatedAt;
  }

  get version(): number {
    return this.#version;
  }

  get isNew(): boolean {
    return this.#version === 0;
  }

  protected touch(): void {
    this.#updatedAt = new Date();
  }

  markPersisted(): void {
    this.#version += 1;
  }
}
