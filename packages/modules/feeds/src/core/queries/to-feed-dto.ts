import { IsoDateTime } from "@job-manager/contracts";
import { type FeedDto, type FeedSourceDto, SOURCES } from "@job-manager/contracts/feeds";
import type { SelectFeed } from "@job-manager/database";

export function toFeedDto(row: SelectFeed): FeedDto {
  return {
    id: row.id,
    source: {
      key: row.sourceKey,
      name: SOURCES[row.sourceKey].name,
      settings: row.settings,
    } as FeedSourceDto,
    interval: row.interval,
    active: row.active,
    lastCollectedAt: row.lastCollectedAt
      ? IsoDateTime.decode(row.lastCollectedAt.toISOString())
      : null,
    nextCollectionAt: IsoDateTime.decode(row.nextCollectionAt.toISOString()),
  };
}
