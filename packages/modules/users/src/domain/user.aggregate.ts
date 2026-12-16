import { generateId } from "@job-manager/lib";
import { AggregateRoot, type AggregateRootProps, AggregateVersion } from "@job-manager/common";
import type { Email } from "@job-manager/contracts";
import type { UserId } from "@job-manager/contracts/users";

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
      version: AggregateVersion.decode(0),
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
