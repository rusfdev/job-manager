import { route } from "../common/route.js";
import { User } from "./user.js";

export const user = {
  me: route({ method: "GET", path: "/users/me" }).output(User),
};
