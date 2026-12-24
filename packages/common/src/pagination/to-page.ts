import type { Page, PaginationLimit } from "@job-manager/contract";

export function toPage<Item, Cursor>(
  items: Item[],
  limit: PaginationLimit,
  getCursor: (last: Item) => Cursor,
): Page<Item, Cursor> {
  const page = items.slice(0, limit);
  const last = items.length > limit ? page.at(-1) : undefined;

  return {
    items: page,
    nextCursor: last ? getCursor(last) : null,
  };
}
