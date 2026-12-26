import { z } from "zod";
import { defineId } from "@job-manager/lib/id";
import { IsoDateTime } from "@job-manager/lib/time";
import { definePage, definePageInput } from "../common/pagination.js";
import { VacancyUrl } from "./vacancy-url.js";

export const VacancyId = defineId<"VacancyId">();
export type VacancyId = z.infer<typeof VacancyId>;

export const VacancyPosition = z.string().trim().min(1).max(200).brand("VacancyPosition");
export type VacancyPosition = z.infer<typeof VacancyPosition>;

export const VacancyDescription = z.string().trim().min(1).max(10_000).brand("VacancyDescription");
export type VacancyDescription = z.infer<typeof VacancyDescription>;

export const VacancyStatus = z.enum([
  "new",
  "hidden",
  "applied",
  "screening_passed",
  "interview_passed",
  "offer",
  "rejected",
  "accepted",
  "offer_declined",
  "offer_revoked",
]);
export type VacancyStatus = z.infer<typeof VacancyStatus>;

export const VacancyTransition = z.enum([
  "apply",
  "hide",
  "pass_screening",
  "pass_interview",
  "mark_rejected",
  "receive_offer",
  "accept_offer",
  "decline_offer",
  "revoke_offer",
]);
export type VacancyTransition = z.infer<typeof VacancyTransition>;

export const Vacancy = z
  .object({
    id: VacancyId,
    url: VacancyUrl,
    status: VacancyStatus,
    position: VacancyPosition,
    description: VacancyDescription,
    createdAt: IsoDateTime,
    updatedAt: IsoDateTime,
  })
  .readonly();
export type Vacancy = z.infer<typeof Vacancy>;

export const VacancyList = definePage(Vacancy, VacancyId);
export type VacancyList = z.infer<typeof VacancyList>;

export const GetVacancyListInput = definePageInput(VacancyId)
  .extend({
    status: VacancyStatus.optional(),
  })
  .readonly();
export type GetVacancyListInput = z.infer<typeof GetVacancyListInput>;

export const CreateVacancyInput = z
  .object({
    url: VacancyUrl,
    position: VacancyPosition,
    description: VacancyDescription,
  })
  .readonly();
export type CreateVacancyInput = z.infer<typeof CreateVacancyInput>;

export const UpdateVacancyInput = z
  .object({
    id: VacancyId,
    position: VacancyPosition.optional(),
    description: VacancyDescription.optional(),
  })
  .refine(({ position, description }) => position !== undefined || description !== undefined)
  .readonly();
export type UpdateVacancyInput = z.infer<typeof UpdateVacancyInput>;

export const DeleteVacancyInput = z
  .object({
    id: VacancyId,
  })
  .readonly();
export type DeleteVacancyInput = z.infer<typeof DeleteVacancyInput>;

export const TransitionVacancyInput = z
  .object({
    id: VacancyId,
    transition: VacancyTransition,
  })
  .readonly();
export type TransitionVacancyInput = z.infer<typeof TransitionVacancyInput>;
