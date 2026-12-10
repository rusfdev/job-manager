import { Entity, type EntityProps } from "./entity.js";

export interface AggregateRootProps<Id extends string = string> extends EntityProps<Id> {
  version: number;
}

export abstract class AggregateRoot<Id extends string = string> extends Entity<Id> {
  readonly #version: number;

  protected constructor(props: AggregateRootProps<Id>) {
    super(props);
    this.#version = props.version;
  }

  get version(): number {
    return this.#version;
  }

  get isNew(): boolean {
    return this.#version === 0;
  }
}
