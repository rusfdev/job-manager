import { Entity, type EntityProps } from "./entity.js";

export interface AggregateRootProps<Id extends string = string> extends EntityProps<Id> {
  version?: number;
}

export abstract class AggregateRoot<Id extends string = string> extends Entity<Id> {
  public readonly version: number;

  protected constructor(props: AggregateRootProps<Id> = {}) {
    super();
    this.version = props.version ?? 0;
  }

  get isNew(): boolean {
    return this.version === 0;
  }
}
