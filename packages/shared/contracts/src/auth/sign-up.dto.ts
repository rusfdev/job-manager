import { z } from "zod";
import { EmailSchema, PasswordSchema } from "@job-manager/kernel";

export const SignUpDtoSchema = z
  .object({
    email: EmailSchema,
    password: PasswordSchema,
  })
  .meta({
    id: "SignUpDto",
  });

export type SignUpDto = z.infer<typeof SignUpDtoSchema>;
