import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { eq } from "drizzle-orm";
import { err, ok, type Result } from "@job-manager/lib/result";
import type { QueryHandler } from "@job-manager/common";
import type { User, UserId } from "@job-manager/contract";
import { type Database, users } from "@job-manager/database";
import { UserNotFoundError } from "../errors/user-not-found-error.js";
import { toUserResponse } from "../mappers/user-mapper.js";

export type GetUserQuery = {
  userId: UserId;
};

export type GetUserResult = Result<User, UserNotFoundError>;

@Injectable()
export class GetUserHandler implements QueryHandler<GetUserQuery, GetUserResult> {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async execute({ userId }: GetUserQuery): Promise<GetUserResult> {
    const [row] = await this.db.select().from(users).where(eq(users.id, userId));

    return row ? ok(toUserResponse(row)) : err(new UserNotFoundError(userId));
  }
}
