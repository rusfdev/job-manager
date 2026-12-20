import { z } from "zod";
import { IsoDateTime } from "../../common/time.js";
import { FeedId } from "../feed/feed-id.js";
import { FeedInterval } from "../feed/feed-interval.js";
import { FeedSourceDto } from "./feed-source-dto.js";

export const FeedDto = z
  .object({
    id: FeedId,
    source: FeedSourceDto,
    interval: FeedInterval,
    active: z.boolean(),
    lastCollectedAt: IsoDateTime.nullable(),
    nextCollectionAt: IsoDateTime,
  })
  .meta({
    id: "FeedDto",
  });

export type FeedDto = z.infer<typeof FeedDto>;
