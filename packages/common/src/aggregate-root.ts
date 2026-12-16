import { z } from "zod";
import { Entity, type EntityProps } from "./entity.js";

export const AggregateVersion = z.number().int().nonnegative().brand("AggregateVersion");

export type AggregateVersion = z.infer<typeof AggregateVersion>;

export interface AggregateRootProps<Id extends string = string> extends EntityProps<Id> {
  version: AggregateVersion;
}

export abstract class AggregateRoot<Id extends string = string> extends Entity<Id> {
  readonly #version: AggregateVersion;

  protected constructor(props: AggregateRootProps<Id>) {
    super(props);
    this.#version = props.version;
  }

  get version(): AggregateVersion {
    return this.#version;
  }

  get isNew(): boolean {
    return this.#version === 0;
  }
}
