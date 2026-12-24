import { snakeCase, text, timestamp, uuid, integer } from "drizzle-orm/pg-core";
import type { Email, UserId, Version } from "@job-manager/contract";

export const users = snakeCase.table("users", {
  id: uuid().$type<UserId>().primaryKey(),
  email: text().$type<Email>().notNull().unique(),
  passwordHash: text().notNull(),
  version: integer().$type<Version>().notNull(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type SelectUser = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
