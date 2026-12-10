import { generateId } from "@job-manager/utils";
import {
  type Email,
  type UserId,
  AggregateRoot,
  type AggregateRootProps,
} from "@job-manager/kernel";

interface UserProps extends AggregateRootProps<UserId> {
  email: Email;
  passwordHash: string;
}

export type CreateUserProps = Pick<UserProps, "email" | "passwordHash">;

export type RestoreUserProps = UserProps;

export class User extends AggregateRoot<UserId> {
  readonly #email: Email;
  #passwordHash: string;

  private constructor(props: UserProps) {
    super(props);
    this.#email = props.email;
    this.#passwordHash = props.passwordHash;
  }

  static create(props: CreateUserProps): User {
    return new User({
      ...props,
      id: generateId(),
      version: 0,
    });
  }

  static restore(props: RestoreUserProps): User {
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
