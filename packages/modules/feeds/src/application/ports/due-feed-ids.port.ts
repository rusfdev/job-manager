import type { FeedId } from "@job-manager/contracts/feeds";

export const DUE_FEED_IDS = Symbol("DueFeedIds");

export interface DueFeedIds {
  execute(params: { now: Date }): Promise<FeedId[]>;
}
