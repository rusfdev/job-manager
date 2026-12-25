import { ok } from "@job-manager/lib/result";
import type { SourceKey } from "@job-manager/contract";
import type { SourceCollector } from "../sources/source-collector.js";

export function createCollector<K extends SourceKey>(
  key: K,
  collect: SourceCollector<K>["collect"] = () => Promise.resolve(ok({ posts: [], rejected: [] })),
): SourceCollector<K> {
  return { key, collect };
}
