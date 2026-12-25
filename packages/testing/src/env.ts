import { z } from "zod";

export const env = z
  .object({
    TEST_DATABASE_URL: z.url(),
  })
  .parse(process.env);
