import { z } from "zod";
import { KeywordSchema, SourceKeySchema } from "@job-manager/kernel";

export const CreateFeedDtoSchema = z
  .object({
    sourceKey: SourceKeySchema,
    keywords: z.array(KeywordSchema).min(1).max(20),
    excludeKeywords: z.array(KeywordSchema).max(20).optional(),
  })
  .meta({
    id: "CreateFeedDto",
  });

export type CreateFeedDto = z.infer<typeof CreateFeedDtoSchema>;
