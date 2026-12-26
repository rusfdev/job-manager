import { HttpClient } from "@nestjs/http-client";
import { assert, describe, expect, it, vi } from "vitest";
import { ZodError } from "zod";
import {
  DjinniSettings,
  VacancyDescription,
  VacancyPosition,
  VacancyUrl,
} from "@job-manager/contract";
import { SourceFailedError } from "../../errors/source-failed-error.js";
import { RssConnector } from "../rss/rss-connector.js";
import { SourceCollectorRegistry } from "../source-collector-registry.js";
import type { CollectedPosts } from "../source-collector.js";
import { DjinniCollector } from "./djinni-collector.js";

const EMPTY_RSS = "<rss><channel><title>Djinni</title></channel></rss>";

function setup() {
  const fetch = vi.fn<typeof globalThis.fetch>();
  const registry = new SourceCollectorRegistry();
  const rss = new RssConnector(new HttpClient({ fetch, retry: false }));
  const collector = new DjinniCollector(rss, registry);
  return { fetch, registry, collector };
}

describe("DjinniCollector", () => {
  it("registers itself as the collector of djinni", () => {
    const { registry, collector } = setup();

    expect(registry.get("djinni")).toBe(collector);
  });

  it.each([
    {
      settings: { keywords: ["rust", "go"] },
      query: "any_of_keywords=rust+go",
    },
    {
      settings: { keywords: ["c++"], excludeKeywords: [] },
      query: "any_of_keywords=c%2B%2B",
    },
    {
      settings: { keywords: ["rust"], excludeKeywords: ["php", "crypto"] },
      query: "any_of_keywords=rust&exclude_keywords=php+crypto",
    },
  ])("requests jobs with $query", async ({ settings, query }) => {
    const { fetch, collector } = setup();
    fetch.mockResolvedValue(new Response(EMPTY_RSS));

    await collector.collect(DjinniSettings.decode(settings));

    expect(fetch.mock.calls.map(([input]) => input)).toEqual([
      new URL(`https://djinni.co/jobs/rss/?${query}`),
    ]);
  });

  it("returns valid posts and rejects invalid ones", async () => {
    const { fetch, collector } = setup();
    fetch.mockResolvedValue(
      new Response(`
        <rss>
          <channel>
            <item>
              <title>PHP Developer</title>
              <link>http://djinni.co/jobs/1-php</link>
              <description>Office in Kyiv</description>
            </item>
            <item>
              <title>Rust Developer</title>
              <link>https://djinni.co/jobs/2-rust/?utm_source=rss</link>
              <description>&lt;p&gt;Remote team&lt;/p&gt;</description>
            </item>
          </channel>
        </rss>
      `),
    );

    const result = await collector.collect(DjinniSettings.decode({ keywords: ["rust"] }));

    assert(result.isOk);
    expect(result.value).toEqual({
      posts: [
        {
          url: VacancyUrl.decode("https://djinni.co/jobs/2-rust"),
          position: VacancyPosition.decode("Rust Developer"),
          description: VacancyDescription.decode("<p>Remote team</p>"),
        },
      ],
      rejected: [
        {
          data: {
            title: "PHP Developer",
            link: "http://djinni.co/jobs/1-php",
            description: "Office in Kyiv",
          },
          reason: expect.any(ZodError),
        },
      ],
    } satisfies CollectedPosts);
  });

  it("returns SourceFailedError when djinni answers with an error", async () => {
    const { fetch, collector } = setup();
    fetch.mockResolvedValue(new Response(EMPTY_RSS, { status: 503 }));

    const result = await collector.collect(DjinniSettings.decode({ keywords: ["rust"] }));

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(SourceFailedError);
  });

  it("returns SourceFailedError when the given signal aborts the request", async () => {
    const { fetch, collector } = setup();
    const controller = new AbortController();
    fetch.mockImplementation((_input, init) => {
      controller.abort();
      init?.signal?.throwIfAborted();
      return Promise.resolve(new Response(EMPTY_RSS));
    });

    const result = await collector.collect(
      DjinniSettings.decode({ keywords: ["rust"] }),
      controller.signal,
    );

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(SourceFailedError);
  });
});
