import type { ArrayToRecord } from "type-fest";
import { z } from "zod";
import { DJINNI } from "./sources/djinni.js";
import { TELEGRAM } from "./sources/telegram.js";

export const SOURCES = [DJINNI, TELEGRAM] as const;
type AnySourceDefinition = (typeof SOURCES)[number];

export const SourceKey = z.enum(SOURCES.map(({ key }) => key));
export type SourceKey = z.infer<typeof SourceKey>;

export const Source = z
  .object({
    key: SourceKey,
    name: z.string(),
  })
  .readonly()
  .brand("Source");
export type Source = z.infer<typeof Source>;

export const SourceList = z.array(Source).readonly().brand("SourceList");
export type SourceList = z.infer<typeof SourceList>;

export const SourceSettings = z.union(SOURCES.map(({ settings }) => settings));
export type SourceSettings = z.infer<typeof SourceSettings>;
export type SourceSettingsOf<K extends SourceKey> = z.infer<
  ArrayToRecord<typeof SOURCES, "key">[K]["settings"]
>;

type SourceVariants<Sources extends readonly AnySourceDefinition[], Shape> = {
  [Index in keyof Sources]: z.ZodObject<
    {
      key: z.ZodLiteral<Sources[Index]["key"]>;
    } & {
      [Field in keyof Shape]: AnySourceDefinition["settings"] extends Shape[Field]
        ? Sources[Index]["settings"]
        : Shape[Field];
    }
  >;
};

export function sourcesToUnion<Shape extends z.ZodRawShape>(
  cb: (source: AnySourceDefinition) => Shape,
) {
  const variants = SOURCES.map((source) => z.object({ ...cb(source), key: z.literal(source.key) }));
  return z.discriminatedUnion("key", variants as unknown as SourceVariants<typeof SOURCES, Shape>);
}
