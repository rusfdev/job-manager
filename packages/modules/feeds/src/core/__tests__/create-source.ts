import { ok } from "@job-manager/lib";
import type { SourceKey } from "@job-manager/contracts/feeds";
import type { Source } from "../sources/source.js";

export function createSource<K extends SourceKey>(
  key: K,
  collect: Source<K>["collect"] = () => Promise.resolve(ok({ posts: [], rejected: [] })),
): Source<K> {
  return { key, name: key, collect };
}
