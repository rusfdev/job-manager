import { z } from "zod";

export const PaginationLimit = z.int().min(1).max(100).brand("PaginationLimit");
export type PaginationLimit = z.infer<typeof PaginationLimit>;
export const DEFAULT_PAGINATION_LIMIT = PaginationLimit.decode(10);

export function definePage<Item extends z.ZodType, Cursor extends z.ZodType>(
  item: Item,
  cursor: Cursor,
) {
  return z
    .object({
      items: z.array(item).readonly(),
      nextCursor: cursor.nullable(),
    })
    .readonly();
}

export type Page<Item, Cursor> = z.infer<
  ReturnType<typeof definePage<z.ZodType<Item>, z.ZodType<Cursor>>>
>;

export function definePageInput<Cursor extends z.ZodType>(cursor: Cursor) {
  return z.object({
    limit: PaginationLimit.optional(),
    cursor: cursor.optional(),
  });
}
