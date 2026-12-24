import { z } from "zod";
import { defineId } from "../common/define-id.js";
import { Email } from "../common/email.js";
import { IsoDateTime } from "../common/time.js";

export const UserId = defineId<"UserId">();
export type UserId = z.infer<typeof UserId>;

export const User = z
  .object({
    id: UserId,
    email: Email,
    createdAt: IsoDateTime,
    updatedAt: IsoDateTime,
  })
  .readonly();
export type User = z.infer<typeof User>;
