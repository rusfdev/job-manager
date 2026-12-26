import { describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { IsoDateTime } from "@job-manager/lib/time";
import {
  type UserId,
  type Vacancy,
  VacancyDescription,
  type VacancyId,
  VacancyPosition,
  VacancyUrl,
} from "@job-manager/contract";
import type { SelectVacancy } from "@job-manager/database";
import { toVacancy } from "./vacancy-mapper.js";

describe("toVacancy", () => {
  it("returns the vacancy without the owner and with dates as ISO strings", () => {
    const row: SelectVacancy = {
      id: generateId<VacancyId>(),
      ownerId: generateId<UserId>(),
      url: VacancyUrl.decode("https://example.com/jobs/rust"),
      position: VacancyPosition.decode("Rust Developer"),
      description: VacancyDescription.decode("<p>Remote team</p>"),
      status: "applied",
      createdAt: new Date("2026-01-02T03:04:05.678Z"),
      updatedAt: new Date("2026-02-03T04:05:06.789Z"),
    };

    const vacancy = toVacancy(row);

    expect(vacancy).toEqual({
      id: row.id,
      url: row.url,
      position: row.position,
      description: row.description,
      status: row.status,
      createdAt: IsoDateTime.decode("2026-01-02T03:04:05.678Z"),
      updatedAt: IsoDateTime.decode("2026-02-03T04:05:06.789Z"),
    } satisfies Vacancy);
  });
});
