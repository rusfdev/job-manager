import type { FeedId } from "@job-manager/contracts/feeds";
import type { Feed } from "../../domain/feed.js";

export const FEED_REPOSITORY = Symbol("FeedRepository");

export interface FeedRepository {
  findById(id: FeedId): Promise<Feed | null>;
  save(feed: Feed): Promise<void>;
  delete(id: FeedId): Promise<void>;
  findIdsDueForCollection(now: Date): Promise<FeedId[]>;
}
