import { z } from "zod";

export const Email = z.email().toLowerCase().max(254).brand("Email");
export type Email = z.infer<typeof Email>;
