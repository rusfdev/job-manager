import { assert, describe, expect, it } from "vitest";
import { VacancyDescription, VacancyStatus, VacancyTransition } from "@job-manager/contract";
import {
  InvalidVacancyDescriptionError,
  InvalidVacancyTransitionError,
  sanitizeDescription,
  TRANSITION_RULES,
  transitionStatus,
} from "./vacancy.js";

const RULES = VacancyTransition.options.map((transition) => {
  const { from, to } = TRANSITION_RULES[transition];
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

describe("sanitizeDescription", () => {
  it.each([
    {
      rule: "keeps allowed tags without attributes",
      description: '<p onclick="alert(1)"><strong>Remote</strong></p>',
      sanitized: "<p><strong>Remote</strong></p>",
    },
    {
      rule: "removes scripts and styles entirely",
      description: "<p>Remote</p><script>alert(1)</script><style>p {}</style>",
      sanitized: "<p>Remote</p>",
    },
    {
      rule: "removes an svg with its text",
      description: "<p>Remote</p><svg><text>Logo</text></svg>",
      sanitized: "<p>Remote</p>",
    },
    {
      rule: "keeps the text of a disallowed tag",
      description: '<p><a href="javascript:alert(1)">Apply</a></p>',
      sanitized: "<p>Apply</p>",
    },
    {
      rule: "escapes special characters",
      description: "Salary 5 < 7k & bonus",
      sanitized: "Salary 5 &lt; 7k &amp; bonus",
    },
  ])("$rule", ({ description, sanitized }) => {
    const result = sanitizeDescription(description);

    assert(result.isOk);
    expect(result.value).toBe(sanitized);
  });

  it("returns InvalidVacancyDescriptionError for a description that is too long after sanitizing", () => {
    const { maxLength } = VacancyDescription;
    assert(maxLength);

    const result = sanitizeDescription("&".padEnd(maxLength, "a"));

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidVacancyDescriptionError);
  });

  it("returns InvalidVacancyDescriptionError for a description without content", () => {
    const result = sanitizeDescription("<script>alert(1)</script>");

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidVacancyDescriptionError);
  });
});

describe("transitionStatus", () => {
  it.each(ALLOWED)("moves from $status to $to by $transition", ({ transition, status, to }) => {
    const result = transitionStatus(status, transition);

    assert(result.isOk);
    expect(result.value).toBe(to);
  });

  it.each(DISALLOWED)(
    "returns InvalidVacancyTransitionError for $transition from $status",
    ({ transition, status }) => {
      const result = transitionStatus(status, transition);

      assert(!result.isOk);
      expect(result.error).toBeInstanceOf(InvalidVacancyTransitionError);
    },
  );
});
