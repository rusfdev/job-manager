import { z } from "zod";

export const FeedId = z.uuid().brand("FeedId").meta({ id: "FeedId" });

export type FeedId = ReturnType<typeof FeedId.parse>;
