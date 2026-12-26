import { z } from "zod";
import { defineId } from "@job-manager/lib/id";
import { definePage, definePageInput } from "../common/pagination.js";
import { IsoDateTime } from "../common/time.js";
import { SourceSettings, sourcesToUnion } from "../source/source.js";

export const FeedId = defineId<"FeedId">();
export type FeedId = z.infer<typeof FeedId>;

export const FeedInterval = z.enum({
  "15m": 15,
  "30m": 30,
  "1h": 60,
  "3h": 180,
  "6h": 360,
  "12h": 720,
  "24h": 1440,
});
export type FeedInterval = z.infer<typeof FeedInterval>;
export const DEFAULT_FEED_INTERVAL = FeedInterval.enum["1h"];

export const FeedSource = sourcesToUnion(({ settings }) => ({
  name: z.string(),
  settings,
}))
  .readonly()
  .brand("FeedSource");
export type FeedSource = z.infer<typeof FeedSource>;

export const Feed = z
  .object({
    id: FeedId,
    source: FeedSource,
    interval: FeedInterval,
    active: z.boolean(),
    lastCollectedAt: IsoDateTime.nullable(),
    nextCollectionAt: IsoDateTime,
    createdAt: IsoDateTime,
    updatedAt: IsoDateTime,
  })
  .readonly()
  .brand("Feed");
export type Feed = z.infer<typeof Feed>;

export const FeedList = definePage(Feed, FeedId).brand("FeedList");
export type FeedList = z.infer<typeof FeedList>;

export const GetFeedListInput = definePageInput(FeedId)
  .extend({
    active: z.boolean().optional(),
  })
  .readonly();
export type GetFeedListInput = z.infer<typeof GetFeedListInput>;

export const GetFeedInput = z
  .object({
    id: FeedId,
  })
  .readonly();
export type GetFeedInput = z.infer<typeof GetFeedInput>;

export const CreateFeedInput = z
  .object({
    source: sourcesToUnion(({ settings }) => ({ settings })).readonly(),
    interval: FeedInterval.optional(),
    active: z.boolean().optional(),
  })
  .readonly();
export type CreateFeedInput = z.infer<typeof CreateFeedInput>;

export const UpdateFeedInput = z
  .object({
    id: FeedId,
    settings: SourceSettings.optional(),
    interval: FeedInterval.optional(),
    active: z.boolean().optional(),
  })
  .readonly();
export type UpdateFeedInput = z.infer<typeof UpdateFeedInput>;

export const DeleteFeedInput = z
  .object({
    id: FeedId,
  })
  .readonly();
export type DeleteFeedInput = z.infer<typeof DeleteFeedInput>;

export const CollectFeedInput = z
  .object({
    id: FeedId,
  })
  .readonly();
export type CollectFeedInput = z.infer<typeof CollectFeedInput>;
