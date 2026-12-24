import { describe, expect, it } from "vitest";
import { createCollector } from "../__tests__/create-collector.js";
import { SourceCollectorRegistry } from "../sources/source-collector-registry.js";
import { GetSourceListHandler } from "./get-source-list.js";

function setup() {
  const sources = new SourceCollectorRegistry();
  const handler = new GetSourceListHandler(sources);
  return { sources, handler };
}

describe("GetSourceListHandler", () => {
  it("returns only the sources with a registered collector", async () => {
    const { sources, handler } = setup();
    sources.register(createCollector("djinni"));

    expect(await handler.execute()).toEqual([{ key: "djinni", name: "Djinni" }]);
  });

  it("returns an empty list when no collector is registered", async () => {
    const { handler } = setup();

    expect(await handler.execute()).toEqual([]);
  });
});
