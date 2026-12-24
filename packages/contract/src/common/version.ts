import { z } from "zod";

export const Version = z.int().nonnegative().brand("Version");
export type Version = z.infer<typeof Version>;
