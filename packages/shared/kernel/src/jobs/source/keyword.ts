import { z } from "zod";

export const KeywordSchema = z.string().min(1).max(50).meta({ id: "Keyword" }).brand("Keyword");

export type Keyword = z.infer<typeof KeywordSchema>;
