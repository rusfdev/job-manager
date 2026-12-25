import { assert, describe, expect, it, vi } from "vitest";
import { ok } from "@job-manager/lib/result";
import { FeedSource } from "@job-manager/contract";
import { createCollector } from "../__tests__/create-collector.js";
import { UnknownSourceError } from "../errors/unknown-source-error.js";
import { SourceCollectorRegistry } from "./source-collector-registry.js";
import type { SourceCollector } from "./source-collector.js";

describe("SourceCollectorRegistry", () => {
  it("returns a registered collector", () => {
    const registry = new SourceCollectorRegistry();
    const djinni = createCollector("djinni");
    registry.register(djinni);
    const collector = registry.get("djinni");

    expect(collector).toBe(djinni);
  });

  it("returns nothing for a key without a registered collector", () => {
    const registry = new SourceCollectorRegistry();
    const collector = registry.get("djinni");

    expect(collector).toBeUndefined();
  });

  it("lists collectors in registration order", () => {
    const registry = new SourceCollectorRegistry();
    const collectors = [createCollector("djinni"), createCollector("telegram")];

    for (const collector of collectors) {
      registry.register(collector);
    }

    expect(registry.list()).toEqual(collectors);
  });

  it("collects the source with the collector of its key", async () => {
    const registry = new SourceCollectorRegistry();
    const collect = vi.fn<SourceCollector<"djinni">["collect"]>(() =>
      Promise.resolve(ok({ posts: [], rejected: [] })),
    );
    registry.register(createCollector("djinni", collect));
    registry.register(createCollector("telegram"));
    const source = FeedSource.decode({
      key: "djinni",
      name: "Djinni",
      settings: { keywords: ["go"] },
    });
    const controller = new AbortController();

    const result = await registry.collect(source, controller.signal);

    assert(result.isOk);
    expect(collect).toHaveBeenCalledExactlyOnceWith(source.settings, controller.signal);
  });

  it("returns UnknownSourceError for a source without a registered collector", async () => {
    const registry = new SourceCollectorRegistry();
    const source = FeedSource.decode({
      key: "djinni",
      name: "Djinni",
      settings: { keywords: ["go"] },
    });

    const result = await registry.collect(source);

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(UnknownSourceError);
  });

  it("refuses a second collector with the same key", () => {
    const registry = new SourceCollectorRegistry();
    const register = () => registry.register(createCollector("djinni"));
    register();

    expect(register).toThrow();
  });
});
