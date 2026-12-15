import type { FeedId } from "@job-manager/contracts/feeds";

export const FEEDS_COLLECT_QUEUE = "feeds-collect";
export const FEEDS_TICK_QUEUE = "feeds-tick";

export const COLLECT_JOB = "collect";
export const TICK_JOB = "tick";

export type CollectJobData = {
  feedId: FeedId;
};
