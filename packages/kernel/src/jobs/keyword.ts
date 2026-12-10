import { z } from "zod";

export const Keyword = z.string().max(50).meta({ id: "Keyword" });

export type Keyword = z.infer<typeof Keyword>;
