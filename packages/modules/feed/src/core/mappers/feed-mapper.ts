import { toIsoDateTime } from "@job-manager/lib/time";
import { Feed as FeedResponse, Version } from "@job-manager/contract";
import type { InsertFeed, SelectFeed } from "@job-manager/database";
import { Feed } from "../domain/feed.js";
import { toFeedSource } from "../domain/to-feed-source.js";

export function toFeedResponse(row: SelectFeed): FeedResponse {
  return FeedResponse.decode({
    id: row.id,
    source: toFeedSource(row.sourceKey, row.settings),
    interval: row.interval,
    active: row.active,
    lastCollectedAt: row.lastCollectedAt ? toIsoDateTime(row.lastCollectedAt) : null,
    nextCollectionAt: toIsoDateTime(row.nextCollectionAt),
    createdAt: toIsoDateTime(row.createdAt),
    updatedAt: toIsoDateTime(row.updatedAt),
  });
}

export function toFeedAggregate(row: SelectFeed): Feed {
  return Feed.restore({
    id: row.id,
    ownerId: row.ownerId,
    source: toFeedSource(row.sourceKey, row.settings),
    interval: row.interval,
    active: row.active,
    lastCollectedAt: row.lastCollectedAt,
    nextCollectionAt: row.nextCollectionAt,
    version: row.version,
  });
}

export function toFeedRow(feed: Feed): InsertFeed {
  return {
    id: feed.id,
    ownerId: feed.ownerId,
    sourceKey: feed.source.key,
    settings: feed.source.settings,
    interval: feed.interval,
    active: feed.active,
    lastCollectedAt: feed.lastCollectedAt,
    nextCollectionAt: feed.nextCollectionAt,
    version: Version.decode(feed.version + 1),
  };
}
