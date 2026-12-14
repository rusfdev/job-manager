import { HttpClient } from "@nestjs/http-client";
import { describe, expect, it } from "vitest";
import { err, unwrap } from "@job-manager/utils";
import { DjinniSourceSettingsSchema } from "@job-manager/kernel";
import { SourceFailedError } from "../../../application/errors/source-failed.error.js";
import type { JobPost } from "../../../domain/job/job-post.js";
import { RssConnector } from "../rss/rss-connector.js";
import { DjinniSource } from "./djinni-source.js";

type RssItem = Record<string, string>;

const SETTINGS = DjinniSourceSettingsSchema.parse({
  keywords: ["rust", "go"],
});

const SETTINGS_WITH_EXCLUDE = DjinniSourceSettingsSchema.parse({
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
    description: "<script>alert(1)</script>ok",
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

function toItem(post: JobPost): RssItem {
  return { title: post.position, link: post.url, description: post.description };
}

function createSource(body: string, status = 200): { source: DjinniSource; requested: string[] } {
  const requested: string[] = [];
  const fetch: typeof globalThis.fetch = (input) => {
    requested.push(input instanceof Request ? input.url : input.toString());
    return Promise.resolve(new Response(body, { status }));
  };
  const rss = new RssConnector(new HttpClient({ fetch, retry: false }));
  return { source: new DjinniSource(rss), requested };
}

describe("DjinniSource", () => {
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

    const { posts, rejected } = unwrap(await source.collect(SETTINGS));

    expect(posts.map((post) => toItem(post))).toEqual(VALID_ITEMS);
    expect(rejected.map(({ raw }) => raw)).toEqual(INVALID_ITEMS);
  });

  it("fails when the connector fails", async () => {
    const { source } = createSource(createRss(RSS_ITEMS), 503);
    const result = await source.collect(SETTINGS);
    expect(result).toEqual(err(expect.any(SourceFailedError)));
  });
});
