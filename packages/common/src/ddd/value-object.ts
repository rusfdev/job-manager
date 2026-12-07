import { isEqual } from "lodash-es";
import type { Primitive } from "type-fest";

export abstract class ValueObject<T extends Record<string, Primitive>> {
  readonly #props: Readonly<T>;

  protected constructor(props: T) {
    this.#props = Object.freeze({ ...props });
  }

  protected get props(): Readonly<T> {
    return this.#props;
  }

  equals(other: this): boolean {
    if (other === this) return true;
    return isEqual(other.props, this.props);
  }
}
