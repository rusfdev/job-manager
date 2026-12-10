import { z } from "zod";

export const EmailSchema = z.email().toLowerCase().max(254).brand("Email").meta({ id: "Email" });

export type Email = z.infer<typeof EmailSchema>;
