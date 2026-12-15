import type { Feed } from "./feed.aggregate.js";

export const FEED_REPOSITORY = Symbol("FeedRepository");

export interface FeedRepository {
  save(feed: Feed): Promise<void>;
}
