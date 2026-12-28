import { Injectable } from "@nestjs/common";
import { PasswordHasher } from "@nestjs/authentication";
import { InjectDrizzle } from "@nestjs/drizzle";
import { generateId } from "@job-manager/lib/id";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type { Email, Password, User } from "@job-manager/contract";
import { type Database, users } from "@job-manager/database";
import { EmailAlreadyExistsError } from "../errors/email-already-exists-error.js";
import { toUser } from "../mappers/user-mapper.js";

export type CreateUserCommand = {
  email: Email;
  password: Password;
};

export type CreateUserResult = Result<User, EmailAlreadyExistsError>;

@Injectable()
export class CreateUserHandler implements CommandHandler<CreateUserCommand, CreateUserResult> {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute(cmd: CreateUserCommand): Promise<CreateUserResult> {
    const passwordHash = await this.passwordHasher.hash(cmd.password);

    const [row] = await this.db
      .insert(users)
      .values({ id: generateId(), email: cmd.email, passwordHash })
      .onConflictDoNothing({ target: users.email })
      .returning();

    return row ? ok(toUser(row)) : err(new EmailAlreadyExistsError());
  }
}
