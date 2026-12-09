import type { FeedId } from "@job-manager/contracts";
import type { Feed } from "./feed.aggregate.js";

export abstract class FeedRepository {
  abstract findById(id: FeedId): Promise<Feed | null>;
  abstract save(feed: Feed): Promise<void>;
  abstract delete(feed: Feed): Promise<void>;
}
