import { defineId } from "../common/id.js";

export const FeedId = defineId("FeedId");

export type FeedId = ReturnType<typeof FeedId.parse>;
