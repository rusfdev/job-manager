import { describe, expect, it } from "vitest";
import { PaginationLimit } from "@job-manager/contract";
import { toPage } from "./to-page.js";

const LIMIT = PaginationLimit.decode(2);

const toItems = (ids: string[]) => ids.map((id) => ({ id }));
const getCursor = (item: { id: string }) => item.id;

describe("toPage", () => {
  it.each([[[]], [["a"]], [["a", "b"]]])("has no next cursor for the items %j", (ids) => {
    expect(toPage(toItems(ids), LIMIT, getCursor)).toEqual({
      items: toItems(ids),
      nextCursor: null,
    });
  });

  it("drops the extra item and takes the next cursor from the last item", () => {
    expect(toPage(toItems(["a", "b", "c"]), LIMIT, getCursor)).toEqual({
      items: toItems(["a", "b"]),
      nextCursor: "b",
    });
  });
});
