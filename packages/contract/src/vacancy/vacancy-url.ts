import { z } from "zod";

export const VacancyUrl = z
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
  .brand("VacancyUrl");
export type VacancyUrl = z.infer<typeof VacancyUrl>;
