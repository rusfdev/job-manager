import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  snakeCase,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import type { AggregateVersion } from "@job-manager/common";
import type { FeedId, FeedInterval, SourceKey, SourceSettings } from "@job-manager/contracts/feeds";
import type { UserId } from "@job-manager/contracts/users";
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
    settingsHash: text()
      .notNull()
      .generatedAlwaysAs(sql`md5(settings::text)`),
    interval: integer().$type<FeedInterval>().notNull(),
    active: boolean().notNull(),
    lastCollectedAt: timestamp({ withTimezone: true }),
    nextCollectionAt: timestamp({ withTimezone: true }).notNull(),
    version: integer().$type<AggregateVersion>().notNull(),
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
    index("feeds_next_collection_at_idx").on(table.nextCollectionAt),
  ],
);

export type SelectFeed = typeof feeds.$inferSelect;
export type InsertFeed = typeof feeds.$inferInsert;
