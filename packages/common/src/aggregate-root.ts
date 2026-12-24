import type { Version } from "@job-manager/contract";
import { Entity, type EntityProps } from "./entity.js";

export interface AggregateRootProps<Id extends string = string> extends EntityProps<Id> {
  version: Version;
}

export abstract class AggregateRoot<Id extends string = string> extends Entity<Id> {
  readonly #version: Version;

  protected constructor(props: AggregateRootProps<Id>) {
    super(props);
    this.#version = props.version;
  }

  get version(): Version {
    return this.#version;
  }

  get isNew(): boolean {
    return this.#version === 0;
  }
}
