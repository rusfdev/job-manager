import { HttpClient } from "@nestjs/http-client";
import { assert, describe, expect, it } from "vitest";
import { SOURCE_SETTINGS } from "@job-manager/contracts/feeds";
import { JOB_DESCRIPTION_MIN_LENGTH } from "@job-manager/contracts/jobs";
import { SourceFailedError } from "../errors/source-failed-error.js";
import { DjinniSource } from "./djinni-source.js";
import { RssConnector } from "./rss-connector.js";
import { SourceRegistry } from "./source-registry.js";
import type { ParsedPost } from "./source.js";

type RssItem = Record<string, string>;

const SETTINGS = SOURCE_SETTINGS["djinni"].settings.decode({
  keywords: ["rust", "go"],
  excludeKeywords: [],
});

const SETTINGS_WITH_EXCLUDE = SOURCE_SETTINGS["djinni"].settings.decode({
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

function createSource(body: string, status = 200): { source: DjinniSource; requested: string[] } {
  const requested: string[] = [];
  const fetch: typeof globalThis.fetch = (input) => {
    requested.push(input instanceof Request ? input.url : input.toString());
    return Promise.resolve(new Response(body, { status }));
  };
  const rss = new RssConnector(new HttpClient({ fetch, retry: false }));
  return { source: new DjinniSource(rss, new SourceRegistry()), requested };
}

describe("DjinniSource", () => {
  it("registers itself in the registry", () => {
    const registry = new SourceRegistry();
    const rss = new RssConnector(new HttpClient({ retry: false }));
    const source = new DjinniSource(rss, registry);

    expect(registry.get("djinni")).toBe(source);
  });

  it("requests jobs by keywords", async () => {
    const { source, requested } = createSource(createRss([]));

    await source.collect(SETTINGS);

    expect(requested).toEqual(["https://djinni.co/jobs/rss/?any_of_keywords=go+rust"]);
  });

  it("excludes keywords when they are given", async () => {
    const { source, requested } = createSource(createRss([]));

    await source.collect(SETTINGS_WITH_EXCLUDE);

    expect(requested).toEqual([
      "https://djinni.co/jobs/rss/?any_of_keywords=rust&exclude_keywords=crypto+php",
    ]);
  });

  it("returns valid posts and rejects the invalid ones", async () => {
    const { source } = createSource(createRss(RSS_ITEMS));

    const result = await source.collect(SETTINGS);

    assert(result.isOk);
    expect(result.value.posts.map((post) => toItem(post))).toEqual(VALID_ITEMS);
    expect(result.value.rejected.map(({ data }) => data)).toEqual(INVALID_ITEMS);
  });

  it("fails when the connector fails", async () => {
    const { source } = createSource(createRss(RSS_ITEMS), 503);

    const result = await source.collect(SETTINGS);

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(SourceFailedError);
  });

  it("aborts the request with the given signal", async () => {
    const rss = new RssConnector(new HttpClient({ fetch: fetchUntilAborted, retry: false }));
    const source = new DjinniSource(rss, new SourceRegistry());
    const controller = new AbortController();

    const pending = source.collect(SETTINGS, controller.signal);
    controller.abort();
    const result = await pending;

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(SourceFailedError);
  });
});
