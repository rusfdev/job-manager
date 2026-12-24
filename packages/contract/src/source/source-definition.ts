import type { z } from "zod";

export type SourceDefinition<Key extends string, Settings extends z.ZodType> = {
  readonly key: Key;
  readonly name: string;
  readonly settings: Settings;
};

export const defineSource = <Key extends string, Settings extends z.ZodType>(
  definition: SourceDefinition<Key, Settings>,
): SourceDefinition<Key, Settings> => Object.freeze(definition);
