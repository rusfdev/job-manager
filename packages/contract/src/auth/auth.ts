import { z } from "zod";
import { Email } from "../common/email.js";
import { Password } from "../common/password.js";
import { UserId } from "../user/user.js";

export const Actor = z
  .object({
    id: UserId,
  })
  .readonly()
  .brand("Actor");
export type Actor = z.infer<typeof Actor>;

export const SignInInput = z
  .object({
    email: Email,
    password: Password,
  })
  .readonly();
export type SignInInput = z.infer<typeof SignInInput>;

export const SignUpInput = z
  .object({
    email: Email,
    password: Password,
  })
  .readonly();
export type SignUpInput = z.infer<typeof SignUpInput>;
