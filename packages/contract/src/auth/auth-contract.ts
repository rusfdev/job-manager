import { route } from "../common/route.js";
import { SignInInput, SignUpInput } from "./auth.js";

export const auth = {
  signUp: route({ method: "POST", path: "/auth/sign-up", successStatus: 204 })
    .errors({
      EMAIL_ALREADY_EXISTS: {},
    })
    .input(SignUpInput),
  signIn: route({ method: "POST", path: "/auth/sign-in", successStatus: 204 })
    .errors({
      INVALID_CREDENTIALS: {},
    })
    .input(SignInInput),
  signOut: route({ method: "POST", path: "/auth/sign-out", successStatus: 204 }),
};
