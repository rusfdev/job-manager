import { index, integer, snakeCase, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import type { AggregateVersion } from "@job-manager/common";
import type {
  JobDescription,
  JobId,
  JobPosition,
  JobStatus,
  JobUrl,
} from "@job-manager/contracts/jobs";
import type { UserId } from "@job-manager/contracts/users";
import { users } from "../user/users.js";

export const jobs = snakeCase.table(
  "jobs",
  {
    id: uuid().$type<JobId>().primaryKey(),
    ownerId: uuid()
      .$type<UserId>()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    url: text().$type<JobUrl>().notNull(),
    position: text().$type<JobPosition>().notNull(),
    description: text().$type<JobDescription>().notNull(),
    status: text().$type<JobStatus>().notNull(),
    version: integer().$type<AggregateVersion>().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    unique("jobs_owner_id_url_unique").on(table.ownerId, table.url),
    index("jobs_owner_id_created_at_idx").on(table.ownerId, table.createdAt),
  ],
);

export type SelectJob = typeof jobs.$inferSelect;
export type InsertJob = typeof jobs.$inferInsert;
