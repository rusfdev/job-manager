import { z } from "zod";
import { Email, Password } from "@job-manager/kernel";

export const SignUpDto = z
  .object({
    email: Email,
    password: Password,
  })
  .meta({
    id: "SignUpDto",
  });

export type SignUpDto = z.infer<typeof SignUpDto>;
