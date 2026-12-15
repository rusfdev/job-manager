import { ok } from "@job-manager/lib";
import type { Source } from "../application/ports/source.port.js";

export function createDjinniSource(
  collect: Source<"djinni">["collect"] = () => Promise.resolve(ok({ posts: [], rejected: [] })),
): Source<"djinni"> {
  return {
    key: "djinni",
    name: "Djinni",
    collect,
  };
}
