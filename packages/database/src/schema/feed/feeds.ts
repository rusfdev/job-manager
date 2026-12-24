import {
  boolean,
  index,
  integer,
  jsonb,
  snakeCase,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type {
  FeedId,
  FeedInterval,
  SourceKey,
  SourceSettings,
  UserId,
  Version,
} from "@job-manager/contract";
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
    settings: jsonb().$type<SourceSettings>().notNull(),
    interval: integer().$type<FeedInterval>().notNull(),
    active: boolean().notNull(),
    lastCollectedAt: timestamp({ withTimezone: true }),
    nextCollectionAt: timestamp({ withTimezone: true }).notNull(),
    version: integer().$type<Version>().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("feeds_owner_id_id_idx").on(table.ownerId, table.id),
    index("feeds_next_collection_at_idx").on(table.nextCollectionAt),
  ],
);

export type SelectFeed = typeof feeds.$inferSelect;
export type InsertFeed = typeof feeds.$inferInsert;
