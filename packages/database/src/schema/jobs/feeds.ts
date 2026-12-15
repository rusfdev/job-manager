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
import type { FeedId, SourceKey, SourceSettings } from "@job-manager/contracts/jobs";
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
    active: boolean().notNull(),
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
