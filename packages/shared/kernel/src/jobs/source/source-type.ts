import { z } from "zod";

export const SourceType = z
  .enum({
    RSS: "rss",
    WEBSITE: "website",
  })
  .meta({
    id: "SourceType",
  });

export type SourceType = z.infer<typeof SourceType>;
