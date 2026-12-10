export interface EntityProps<Id extends string = string> {
  id: Id;
}

export abstract class Entity<Id extends string = string> {
  readonly #id: Id;

  protected constructor(props: EntityProps<Id>) {
    this.#id = props.id;
  }

  get id(): Id {
    return this.#id;
  }
}
