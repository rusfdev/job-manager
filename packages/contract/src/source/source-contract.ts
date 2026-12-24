import { z } from "zod";
import { route } from "../common/route.js";
import { Source } from "./source.js";

export const source = {
  list: route({ method: "GET", path: "/sources" }).output(z.array(Source).readonly()),
};
