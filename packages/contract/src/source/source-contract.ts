import { route } from "../common/route.js";
import { SourceList } from "./source.js";

export const source = {
  list: route({ method: "GET", path: "/sources" }).output(SourceList),
};
