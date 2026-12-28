import { Injectable } from "@nestjs/common";
import { PasswordHasher } from "@nestjs/authentication";
import { InjectDrizzle } from "@nestjs/drizzle";
import { eq } from "drizzle-orm";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { CommandHandler } from "@job-manager/common";
import type { Email, UserId } from "@job-manager/contract";
import { type Database, transaction, users } from "@job-manager/database";
import { InvalidCredentialsError } from "../errors/invalid-credentials-error.js";

export type VerifyCredentialsCommand = {
  email: Email;
  password: string;
};

export type VerifyCredentialsResult = Result<UserId, InvalidCredentialsError>;

@Injectable()
export class VerifyCredentialsHandler implements CommandHandler<
  VerifyCredentialsCommand,
  VerifyCredentialsResult
> {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute(cmd: VerifyCredentialsCommand): Promise<VerifyCredentialsResult> {
    return await transaction(this.db, async (tx) => {
      const [user] = await tx.select().from(users).where(eq(users.email, cmd.email)).for("update");
      const isValid = await this.passwordHasher.verify(cmd.password, user?.passwordHash);
      if (!user || !isValid) return err(new InvalidCredentialsError());

      if (this.passwordHasher.needsRehash(user.passwordHash)) {
        const passwordHash = await this.passwordHasher.hash(cmd.password);
        await tx.update(users).set({ passwordHash }).where(eq(users.id, user.id));
      }

      return ok(user.id);
    });
  }
}
