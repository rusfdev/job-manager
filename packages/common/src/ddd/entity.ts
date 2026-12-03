import { generateId } from "../utils/generate-id.js";

export interface EntityProps<Id extends string = string> {
  id?: Id;
}

export abstract class Entity<Id extends string = string> {
  public readonly id: Id;

  protected constructor(props: EntityProps<Id> = {}) {
    this.id = props.id ?? generateId();
  }
}
