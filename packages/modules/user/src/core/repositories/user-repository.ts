import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import { OptimisticConcurrencyError, UniqueConstraintError } from "@job-manager/common";
import type { Email } from "@job-manager/contract";
import { type Database, users, isUniqueConstraintError } from "@job-manager/database";
import type { User } from "../domain/user.js";
import { toUserAggregate, toUserRow } from "../mappers/user-mapper.js";

@Injectable()
export class UserRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async existsByEmail(email: Email): Promise<boolean> {
    const [row] = await this.db.select().from(users).where(eq(users.email, email));
    return row !== undefined;
  }

  async findByEmail(email: Email): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(eq(users.email, email));
    return row ? toUserAggregate(row) : null;
  }

  async save(user: User): Promise<void> {
    try {
      if (user.isNew) {
        await this.insert(user);
      } else {
        await this.update(user);
      }
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new UniqueConstraintError({ cause: error });
      }
      throw error;
    }
  }

  private async insert(user: User): Promise<void> {
    await this.db.insert(users).values(toUserRow(user));
  }

  private async update(user: User): Promise<void> {
    const [updated] = await this.db
      .update(users)
      .set(toUserRow(user))
      .where(and(eq(users.id, user.id), eq(users.version, user.version)))
      .returning();

    if (!updated) {
      throw new OptimisticConcurrencyError(user.id);
    }
  }
}
