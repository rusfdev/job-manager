import type { UnionToTuple, ValueOf } from "type-fest";
import { z } from "zod";
import { SOURCES, type SourceKey, type Sources } from "../source/source.js";

type FeedSourceVariant<K extends SourceKey> = z.ZodObject<{
  key: z.ZodLiteral<K>;
  settings: Sources[K]["settingsSchema"];
}>;

export const FeedSource = z
  .discriminatedUnion(
    "key",
    Object.entries(SOURCES).map(([key, { settingsSchema }]) => {
      return z.object({ key: z.literal(key), settings: settingsSchema });
    }) as UnionToTuple<ValueOf<{ [K in SourceKey]: FeedSourceVariant<K> }>>,
  )
  .meta({ id: "FeedSource" });
export type FeedSource = z.infer<typeof FeedSource>;
export type FeedSourceOf<K extends SourceKey> = Extract<FeedSource, { key: K }>;
