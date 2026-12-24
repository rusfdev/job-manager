import { index, integer, snakeCase, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import type {
  UserId,
  VacancyDescription,
  VacancyId,
  VacancyPosition,
  VacancyStatus,
  VacancyUrl,
  Version,
} from "@job-manager/contract";
import { users } from "../user/users.js";

export const vacancies = snakeCase.table(
  "vacancies",
  {
    id: uuid().$type<VacancyId>().primaryKey(),
    ownerId: uuid()
      .$type<UserId>()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    url: text().$type<VacancyUrl>().notNull(),
    position: text().$type<VacancyPosition>().notNull(),
    description: text().$type<VacancyDescription>().notNull(),
    status: text().$type<VacancyStatus>().notNull(),
    version: integer().$type<Version>().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    unique("vacancies_owner_id_url_unique").on(table.ownerId, table.url),
    index("vacancies_owner_id_id_idx").on(table.ownerId, table.id),
  ],
);

export type SelectVacancy = typeof vacancies.$inferSelect;
export type InsertVacancy = typeof vacancies.$inferInsert;
