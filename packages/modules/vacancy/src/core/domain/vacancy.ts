import sanitize from "sanitize-html";
import { err, ok, type Result } from "@job-manager/lib/result";
import { BaseError } from "@job-manager/common";
import {
  VacancyDescription,
  type VacancyId,
  type VacancyStatus,
  type VacancyTransition,
  type VacancyUrl,
} from "@job-manager/contract";

type TransitionRule = {
  readonly from: readonly [VacancyStatus, ...VacancyStatus[]];
  readonly to: VacancyStatus;
};

export const INITIAL_STATUS: VacancyStatus = "new";

export const TRANSITION_RULES: Readonly<Record<VacancyTransition, TransitionRule>> = {
  apply: {
    from: ["new", "hidden"],
    to: "applied",
  },
  hide: {
    from: ["new"],
    to: "hidden",
  },
  pass_screening: {
    from: ["applied"],
    to: "screening_passed",
  },
  pass_interview: {
    from: ["applied", "screening_passed"],
    to: "interview_passed",
  },
  mark_rejected: {
    from: ["applied", "screening_passed", "interview_passed"],
    to: "rejected",
  },
  receive_offer: {
    from: ["interview_passed"],
    to: "offer",
  },
  accept_offer: {
    from: ["offer"],
    to: "accepted",
  },
  decline_offer: {
    from: ["offer"],
    to: "offer_declined",
  },
  revoke_offer: {
    from: ["offer"],
    to: "offer_revoked",
  },
};

export class VacancyNotFoundError extends BaseError {
  readonly code = "VACANCY_NOT_FOUND";
  constructor(
    readonly vacancyId: VacancyId,
    options?: ErrorOptions,
  ) {
    super(`Vacancy not found: ${vacancyId}`, options);
  }
}

export class VacancyAlreadyExistsError extends BaseError {
  readonly code = "VACANCY_ALREADY_EXISTS";
  constructor(
    readonly url: VacancyUrl,
    options?: ErrorOptions,
  ) {
    super(`Vacancy already exists: ${url}`, options);
  }
}

export class InvalidVacancyDescriptionError extends BaseError {
  readonly code = "INVALID_VACANCY_DESCRIPTION";
  constructor(options?: ErrorOptions) {
    super("Vacancy description is empty or too long after sanitizing", options);
  }
}

export class InvalidVacancyTransitionError extends BaseError {
  readonly code = "INVALID_VACANCY_TRANSITION";
  constructor(transition: VacancyTransition, status: VacancyStatus, options?: ErrorOptions) {
    super(`Cannot ${transition} a vacancy in status: ${status}`, options);
  }
}

export function sanitizeDescription(
  html: string,
): Result<VacancyDescription, InvalidVacancyDescriptionError> {
  const sanitized = sanitize(html, {
    // oxfmt-ignore
    allowedTags: [
      "p", "br", "ul", "ol", "li", "strong", "b", 
      "i", "h1", "h2", "h3", "h4", "h5", "h6", "em"
    ],
    allowedAttributes: {},
    // oxfmt-ignore
    nonTextTags: [
      "script", "style", "textarea", "option", "xmp", "math",
      "noscript", "template", "iframe", "object", "svg", 
    ],
  });
  try {
    return ok(VacancyDescription.parse(sanitized));
  } catch (error) {
    return err(new InvalidVacancyDescriptionError({ cause: error }));
  }
}

export function transitionStatus(
  status: VacancyStatus,
  transition: VacancyTransition,
): Result<VacancyStatus, InvalidVacancyTransitionError> {
  const { from, to } = TRANSITION_RULES[transition];
  if (!from.includes(status)) return err(new InvalidVacancyTransitionError(transition, status));
  return ok(to);
}
