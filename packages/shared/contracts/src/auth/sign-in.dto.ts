import { z } from "zod";
import { EmailSchema } from "@job-manager/kernel";

export const SignInDtoSchema = z
  .object({
    email: EmailSchema,
    password: z.string().nonempty(),
  })
  .meta({
    id: "SignInDto",
  });

export type SignInDto = z.infer<typeof SignInDtoSchema>;
