import { HttpClient } from "@nestjs/http-client";
import { assert, describe, expect, it } from "vitest";
import { SOURCES } from "@job-manager/contracts/feeds";
import { JOB_DESCRIPTION_MIN_LENGTH } from "@job-manager/contracts/jobs";
import { SourceFailedError } from "../../errors/source-failed-error.js";
import { RssConnector } from "../rss/rss-connector.js";
import { SourceCollectorRegistry } from "../source-collector-registry.js";
import type { ParsedPost } from "../source-collector.js";
import { DjinniCollector } from "./djinni-collector.js";

type RssItem = Record<string, string>;

const SETTINGS = SOURCES["djinni"].settingsSchema.decode({
  keywords: ["rust", "go"],
  excludeKeywords: [],
});

const SETTINGS_WITH_EXCLUDE = SOURCES["djinni"].settingsSchema.decode({
  keywords: ["rust"],
  excludeKeywords: ["php", "crypto"],
});

const VALID_ITEMS: RssItem[] = [
  {
    title: "Rust Developer",
    link: "https://djinni.co/jobs/1-rust",
    description: "<p>Remote, full-time</p>",
  },
  {
    title: "Go Developer",
    link: "https://djinni.co/jobs/2-go",
    description: "Office, full-time",
  },
];

const INVALID_ITEMS: RssItem[] = [
  {
    title: "PHP Developer",
    link: "http://djinni.co/jobs/3-php",
    description: "Remote, full-time",
  },
  {
    title: "Scala Developer",
    description: "Remote, full-time",
  },
  {
    title: "Kotlin Developer",
    link: "https://djinni.co/jobs/4-kotlin",
    description: "a".repeat(JOB_DESCRIPTION_MIN_LENGTH - 1),
  },
];

const RSS_ITEMS: RssItem[] = [...VALID_ITEMS, ...INVALID_ITEMS];

function escape(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function createRss(items: RssItem[]): string {
  const xml = items.map((item) => {
    const tags = Object.entries(item).map(([tag, value]) => `<${tag}>${escape(value)}</${tag}>`);
    return `<item>${tags.join("")}</item>`;
  });

  return `<rss version="2.0"><channel><title>Djinni</title>${xml.join("")}</channel></rss>`;
}

function toItem(post: ParsedPost): RssItem {
  return { title: post.position, link: post.url, description: post.description };
}

const fetchUntilAborted: typeof globalThis.fetch = (_input, init) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
  });

function createCollector(
  body: string,
  status = 200,
): { collector: DjinniCollector; requested: string[] } {
  const requested: string[] = [];
  const fetch: typeof globalThis.fetch = (input) => {
    requested.push(input instanceof Request ? input.url : input.toString());
    return Promise.resolve(new Response(body, { status }));
  };
  const rss = new RssConnector(new HttpClient({ fetch, retry: false }));
  return { collector: new DjinniCollector(rss, new SourceCollectorRegistry()), requested };
}

describe("DjinniCollector", () => {
  it("registers itself in the registry", () => {
    const registry = new SourceCollectorRegistry();
    const rss = new RssConnector(new HttpClient({ retry: false }));
    const collector = new DjinniCollector(rss, registry);

    expect(registry.get("djinni")).toBe(collector);
  });

  it("requests jobs by keywords", async () => {
    const { collector, requested } = createCollector(createRss([]));

    await collector.collect(SETTINGS);

    expect(requested).toEqual(["https://djinni.co/jobs/rss/?any_of_keywords=rust+go"]);
  });

  it("excludes keywords when they are given", async () => {
    const { collector, requested } = createCollector(createRss([]));

    await collector.collect(SETTINGS_WITH_EXCLUDE);

    expect(requested).toEqual([
      "https://djinni.co/jobs/rss/?any_of_keywords=rust&exclude_keywords=php+crypto",
    ]);
  });

  it("returns valid posts and rejects the invalid ones", async () => {
    const { collector } = createCollector(createRss(RSS_ITEMS));

    const result = await collector.collect(SETTINGS);

    assert(result.isOk);
    expect(result.value.posts.map((post) => toItem(post))).toEqual(VALID_ITEMS);
    expect(result.value.rejected.map(({ data }) => data)).toEqual(INVALID_ITEMS);
  });

  it("fails when the connector fails", async () => {
    const { collector } = createCollector(createRss(RSS_ITEMS), 503);

    const result = await collector.collect(SETTINGS);

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(SourceFailedError);
  });

  it("aborts the request with the given signal", async () => {
    const rss = new RssConnector(new HttpClient({ fetch: fetchUntilAborted, retry: false }));
    const collector = new DjinniCollector(rss, new SourceCollectorRegistry());
    const controller = new AbortController();

    const pending = collector.collect(SETTINGS, controller.signal);
    controller.abort();
    const result = await pending;

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(SourceFailedError);
  });
});
