import { z } from "zod";

export const JobUrlSchema = z
  .url({
    protocol: /^https$/u,
    normalize: true,
  })
  .transform((href) => {
    return href
      .replace(/[?#].*$/u, "")
      .replace(/^https:\/\/www\./u, "https://")
      .replace(/(?<=^https:\/\/[^/]+\/.*?)\/+$/u, "");
  })
  .brand("JobUrl")
  .meta({ id: "JobUrl" });

export type JobUrl = z.infer<typeof JobUrlSchema>;
