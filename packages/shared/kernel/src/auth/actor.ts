import { z } from "zod";
import { UserIdSchema } from "./user-id.js";

export const ActorSchema = z
  .object({
    id: UserIdSchema,
  })
  .readonly()
  .meta({
    id: "Actor",
  });

export type Actor = z.infer<typeof ActorSchema>;
