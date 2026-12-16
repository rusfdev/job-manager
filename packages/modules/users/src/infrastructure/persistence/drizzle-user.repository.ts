import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import {
  AggregateVersion,
  OptimisticConcurrencyError,
  UniqueConstraintError,
} from "@job-manager/common";
import type { Email } from "@job-manager/contracts";
import {
  type Database,
  type SelectUser,
  users,
  isUniqueConstraintError,
} from "@job-manager/database";
import { User } from "../../domain/user.aggregate.js";
import type { UserRepository } from "../../domain/user.repository.js";

@Injectable()
export class DrizzleUserRepository implements UserRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async existsByEmail(email: Email): Promise<boolean> {
    const [row] = await this.db.select().from(users).where(eq(users.email, email));
    return row !== undefined;
  }

  async findByEmail(email: Email): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(eq(users.email, email));
    return row ? this.toDomain(row) : null;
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
    await this.db.insert(users).values({
      id: user.id,
      email: user.email,
      passwordHash: user.passwordHash,
      version: AggregateVersion.decode(1),
    });
  }

  private async update(user: User): Promise<void> {
    const [updated] = await this.db
      .update(users)
      .set({
        email: user.email,
        passwordHash: user.passwordHash,
        version: AggregateVersion.decode(user.version + 1),
      })
      .where(and(eq(users.id, user.id), eq(users.version, user.version)))
      .returning();

    if (!updated) {
      throw new OptimisticConcurrencyError();
    }
  }

  private toDomain(row: SelectUser): User {
    return User.restore({
      id: row.id,
      email: row.email,
      passwordHash: row.passwordHash,
      version: row.version,
    });
  }
}
