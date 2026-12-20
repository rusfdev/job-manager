import { z } from "zod";
import { Email } from "../../common/email.js";
import { Password } from "../../users/password.js";

export const SignUpDto = z
  .object({
    email: Email,
    password: Password,
  })
  .meta({
    id: "SignUpDto",
  });

export type SignUpDto = z.infer<typeof SignUpDto>;
