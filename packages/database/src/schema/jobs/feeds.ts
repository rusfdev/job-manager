import {
  boolean,
  index,
  integer,
  snakeCase,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import type { FeedId, SourceKey, UserId } from "@job-manager/contracts";
import { users } from "../user/users.js";

export const feeds = snakeCase.table(
  "feeds",
  {
    id: uuid().$type<FeedId>().primaryKey(),
    ownerId: uuid()
      .$type<UserId>()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sourceKey: text().$type<SourceKey>().notNull(),
    keywords: text().array().notNull(),
    excludeKeywords: text().array().notNull().default([]),
    settingsHash: text().notNull(),
    active: boolean().notNull().default(true),
    version: integer().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    unique("feeds_owner_id_source_key_settings_hash_unique").on(
      table.ownerId,
      table.sourceKey,
      table.settingsHash,
    ),
    index("feeds_owner_id_created_at_idx").on(table.ownerId, table.createdAt),
  ],
);

export type SelectFeed = typeof feeds.$inferSelect;
export type InsertFeed = typeof feeds.$inferInsert;
