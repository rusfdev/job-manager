import { AggregateRoot, type AggregateRootProps } from "@job-manager/common";
import type { Email } from "@job-manager/contracts";
import { type UserId } from "@job-manager/contracts/auth";

export interface UserProps extends AggregateRootProps<UserId> {
  email: Email;
  passwordHash: string;
}

export class User extends AggregateRoot<UserId> {
  readonly #email: Email;
  #passwordHash: string;

  private constructor(props: UserProps) {
    super(props);
    this.#email = props.email;
    this.#passwordHash = props.passwordHash;
  }

  static create(props: UserProps): User {
    return new User(props);
  }

  static restore(props: UserProps): User {
    return new User(props);
  }

  get email(): Email {
    return this.#email;
  }

  get passwordHash(): string {
    return this.#passwordHash;
  }

  changePasswordHash(passwordHash: string): void {
    this.#passwordHash = passwordHash;
  }
}
