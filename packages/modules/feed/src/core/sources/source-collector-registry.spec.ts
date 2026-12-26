import { assert, describe, expect, it } from "vitest";
import { ok } from "@job-manager/lib/result";
import {
  DjinniSettings,
  FeedSource,
  VacancyDescription,
  VacancyPosition,
  VacancyUrl,
} from "@job-manager/contract";
import { createCollector } from "../__tests__/create-collector.js";
import { UnknownSourceError } from "../errors/unknown-source-error.js";
import { SourceCollectorRegistry } from "./source-collector-registry.js";
import type { CollectedPosts } from "./source-collector.js";

const SOURCE = FeedSource.decode({
  key: "djinni",
  name: "Djinni",
  settings: DjinniSettings.decode({ keywords: ["go"] }),
});

describe("SourceCollectorRegistry", () => {
  it("collects a source with the collector of its key", async () => {
    const registry = new SourceCollectorRegistry();
    const collected: CollectedPosts = {
      posts: [
        {
          url: VacancyUrl.decode("https://djinni.co/jobs/1-go"),
          position: VacancyPosition.decode("Go Developer"),
          description: VacancyDescription.decode("<p>Remote team</p>"),
        },
      ],
      rejected: [],
    };
    registry.register(createCollector("telegram"));
    registry.register(createCollector("djinni", () => Promise.resolve(ok(collected))));

    const result = await registry.collect(SOURCE);

    assert(result.isOk);
    expect(result.value).toEqual(collected);
  });

  it("returns UnknownSourceError for a source without a collector", async () => {
    const registry = new SourceCollectorRegistry();
    registry.register(createCollector("telegram"));

    const result = await registry.collect(SOURCE);

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(UnknownSourceError);
  });

  it("throws for a second collector of the same source and keeps the first one", () => {
    const registry = new SourceCollectorRegistry();
    const firstCollector = createCollector("djinni");
    const secondCollector = createCollector("djinni");
    registry.register(firstCollector);

    expect(() => registry.register(secondCollector)).toThrow(
      'Collector for source "djinni" is already registered',
    );
    expect(registry.get("djinni")).toBe(firstCollector);
  });
});
