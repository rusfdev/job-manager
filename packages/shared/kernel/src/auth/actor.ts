import { z } from "zod";
import { UserId } from "./user-id.js";

export const Actor = z
  .object({
    id: UserId,
  })
  .readonly()
  .meta({
    id: "Actor",
  });

export type Actor = z.infer<typeof Actor>;
