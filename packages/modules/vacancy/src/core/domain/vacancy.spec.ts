import { assert, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import {
  VacancyDescription,
  VacancyPosition,
  VacancyStatus,
  VacancyTransition,
  VacancyUrl,
  Version,
} from "@job-manager/contract";
import { InvalidVacancyTransitionError } from "./errors/invalid-vacancy-transition-error.js";
import { VacancyPost } from "./vacancy-post.js";
import {
  VACANCY_TRANSITION_RULES,
  type VacancyTransitionRule,
} from "./vacancy-transition-rules.js";
import { Vacancy } from "./vacancy.js";

const RULES = VacancyTransition.options.map((transition) => {
  const { from, to }: VacancyTransitionRule = VACANCY_TRANSITION_RULES[transition];
  return { transition, from, to };
});

const ALLOWED = RULES.flatMap(({ transition, from, to }) =>
  from.map((status) => ({ transition, status, to })),
);

const DISALLOWED = RULES.flatMap(({ transition, from }) =>
  VacancyStatus.options
    .filter((status) => !from.includes(status))
    .map((status) => ({ transition, status })),
);

function restoreVacancy(status: VacancyStatus): Vacancy {
  return Vacancy.restore({
    id: generateId(),
    ownerId: generateId(),
    post: VacancyPost.restore({
      url: VacancyUrl.decode("https://example.com/jobs/1"),
      position: VacancyPosition.decode("Rust Developer"),
      description: VacancyDescription.decode("<p>Remote team</p>"),
    }),
    status,
    version: Version.decode(1),
  });
}

describe("Vacancy", () => {
  it.each(ALLOWED)("moves from $status to $to by $transition", ({ transition, status, to }) => {
    const vacancy = restoreVacancy(status);

    const result = vacancy.transition(transition);

    assert(result.isOk);
    expect(vacancy.status).toBe(to);
  });

  it.each(DISALLOWED)(
    "returns InvalidVacancyTransitionError for $transition from $status and keeps the status",
    ({ transition, status }) => {
      const vacancy = restoreVacancy(status);

      const result = vacancy.transition(transition);

      assert(!result.isOk);
      expect(result.error).toBeInstanceOf(InvalidVacancyTransitionError);
      expect(vacancy.status).toBe(status);
    },
  );
});
