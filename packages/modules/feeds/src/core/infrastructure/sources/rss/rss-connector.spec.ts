import { HttpClient } from "@nestjs/http-client";
import { assert, describe, expect, it } from "vitest";
import { SourceFailedError } from "../../../application/errors/source-failed.error.js";
import { RssConnector } from "./rss-connector.js";

type RssItem = Record<string, string | string[]>;

const RSS_URL = new URL("https://example.com/rss");

const RSS_ITEMS: RssItem[] = [
  {
    title: "Rust Developer",
    link: "https://example.com/jobs/1-rust",
    description: "Remote, full-time",
    guid: "1",
    category: ["backend", "rust"],
  },
  {
    title: "Python Developer",
  },
  {
    title: "Go Developer",
    link: "not a url",
  },
];

function createRss(items: RssItem[]): string {
  const xml = items.map((item) => {
    const tags = Object.entries(item).flatMap(([tag, value]) =>
      [value].flat().map((text) => `<${tag}>${text}</${tag}>`),
    );
    return `<item>${tags.join("")}</item>`;
  });

  return `<rss version="2.0"><channel><title>Jobs</title>${xml.join("")}</channel></rss>`;
}

function createFetch(outcome: Response | Error): typeof globalThis.fetch {
  if (outcome instanceof Error) return () => Promise.reject(outcome);
  return () => Promise.resolve(outcome);
}

const fetchUntilAborted: typeof globalThis.fetch = (_input, init) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
  });

function createConnector(fetch: typeof globalThis.fetch): RssConnector {
  return new RssConnector(new HttpClient({ fetch, retry: false }));
}

describe("RssConnector", () => {
  it("returns the items of the channel as they are", async () => {
    const fetch = createFetch(new Response(createRss(RSS_ITEMS)));
    const connector = createConnector(fetch);

    const result = await connector.fetch(RSS_URL);

    assert(result.isOk);
    expect(result.value).toEqual(RSS_ITEMS);
  });

  it("returns a single item as a list", async () => {
    const items = RSS_ITEMS.slice(0, 1);
    const fetch = createFetch(new Response(createRss(items)));
    const connector = createConnector(fetch);

    const result = await connector.fetch(RSS_URL);

    assert(result.isOk);
    expect(result.value).toEqual(items);
  });

  it("returns an empty list when the channel has no items", async () => {
    const fetch = createFetch(new Response(createRss([])));
    const connector = createConnector(fetch);

    const result = await connector.fetch(RSS_URL);

    assert(result.isOk);
    expect(result.value).toEqual([]);
  });

  it("fails when the request fails", async () => {
    const fetch = createFetch(new TypeError("fetch failed"));
    const connector = createConnector(fetch);

    const result = await connector.fetch(RSS_URL);

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(SourceFailedError);
  });

  it("fails when the response is not xml", async () => {
    const fetch = createFetch(new Response("not xml"));
    const connector = createConnector(fetch);

    const result = await connector.fetch(RSS_URL);

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(SourceFailedError);
  });

  it("fails when the xml is not rss", async () => {
    const fetch = createFetch(new Response("<html><body></body></html>"));
    const connector = createConnector(fetch);

    const result = await connector.fetch(RSS_URL);

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(SourceFailedError);
  });

  it("fails when the request is aborted", async () => {
    const connector = createConnector(fetchUntilAborted);
    const controller = new AbortController();

    const pending = connector.fetch(RSS_URL, controller.signal);
    controller.abort();

    const result = await pending;

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(SourceFailedError);
  });
});
