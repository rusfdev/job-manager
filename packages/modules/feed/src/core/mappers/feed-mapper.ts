import { unwrap } from "@job-manager/lib/result";
import { toIsoDateTime } from "@job-manager/lib/time";
import { Feed } from "@job-manager/contract";
import type { SelectFeed } from "@job-manager/database";
import { toFeedSource } from "../domain/feed.js";

export function toFeed(row: SelectFeed): Feed {
  return Feed.decode({
    id: row.id,
    source: unwrap(toFeedSource(row.sourceKey, row.settings)),
    interval: row.interval,
    active: row.active,
    lastCollectedAt: row.lastCollectedAt ? toIsoDateTime(row.lastCollectedAt) : null,
    nextCollectionAt: toIsoDateTime(row.nextCollectionAt),
    createdAt: toIsoDateTime(row.createdAt),
    updatedAt: toIsoDateTime(row.updatedAt),
  });
}
