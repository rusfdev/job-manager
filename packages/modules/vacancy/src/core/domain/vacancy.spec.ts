import { assert, describe, expect, it } from "vitest";
import { generateId } from "@job-manager/lib/id";
import { unwrap } from "@job-manager/lib/result";
import {
  type UserId,
  VacancyDescription,
  VacancyPosition,
  VacancyStatus,
  VacancyTransition,
  VacancyUrl,
  Version,
} from "@job-manager/contract";
import { InvalidVacancyTransitionError } from "./errors/invalid-vacancy-transition-error.js";
import { VacancyPost } from "./vacancy-post.js";
import { Vacancy } from "./vacancy.js";

const POST = unwrap(
  VacancyPost.create({
    url: VacancyUrl.parse("https://example.com/jobs/1"),
    position: VacancyPosition.parse("Rust Developer"),
    description: VacancyDescription.parse("<p>Remote team</p>"),
  }),
);

const ALLOWED: Record<VacancyStatus, Partial<Record<VacancyTransition, VacancyStatus>>> = {
  new: { apply: "applied", hide: "hidden" },
  hidden: { apply: "applied" },
  applied: {
    pass_screening: "screening_passed",
    pass_interview: "interview_passed",
    mark_rejected: "rejected",
  },
  screening_passed: { pass_interview: "interview_passed", mark_rejected: "rejected" },
  interview_passed: { receive_offer: "offer", mark_rejected: "rejected" },
  offer: {
    accept_offer: "accepted",
    decline_offer: "offer_declined",
    revoke_offer: "offer_revoked",
  },
  rejected: {},
  accepted: {},
  offer_declined: {},
  offer_revoked: {},
};

const CASES = VacancyStatus.options.flatMap((from) =>
  VacancyTransition.options.map((transition) => ({
    from,
    transition,
    to: ALLOWED[from][transition],
  })),
);

function restoreVacancy(status: VacancyStatus): Vacancy {
  return Vacancy.restore({
    id: generateId(),
    ownerId: generateId(),
    post: POST,
    status,
    version: Version.decode(1),
  });
}

describe("Vacancy", () => {
  it("creates a new vacancy of the owner with the given post", () => {
    const ownerId = generateId<UserId>();

    const vacancy = Vacancy.create({ ownerId, post: POST });

    expect(vacancy.isNew).toBe(true);
    expect(vacancy.status).toBe("new");
    expect(vacancy.ownerId).toBe(ownerId);
    expect(vacancy.post.equals(POST)).toBe(true);
  });

  it("is owned only by its owner", () => {
    const ownerId = generateId<UserId>();

    const vacancy = Vacancy.create({ ownerId, post: POST });

    expect(vacancy.isOwnedBy(ownerId)).toBe(true);
    expect(vacancy.isOwnedBy(generateId<UserId>())).toBe(false);
  });
});

describe("Vacancy transitions", () => {
  it.each(CASES.filter(({ to }) => to))(
    "$transition moves a vacancy from $from to $to",
    ({ from, transition, to }) => {
      const vacancy = restoreVacancy(from);

      const result = vacancy.transition(transition);

      expect(result.isOk).toBe(true);
      expect(vacancy.status).toBe(to);
    },
  );

  it.each(CASES.filter(({ to }) => !to))(
    "$transition returns InvalidVacancyTransitionError from $from and changes nothing",
    ({ from, transition }) => {
      const vacancy = restoreVacancy(from);

      const result = vacancy.transition(transition);

      assert(!result.isOk);
      expect(result.error).toBeInstanceOf(InvalidVacancyTransitionError);
      expect(vacancy.status).toBe(from);
    },
  );
});
