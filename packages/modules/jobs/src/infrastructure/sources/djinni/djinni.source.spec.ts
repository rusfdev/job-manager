import { afterEach, describe, expect, it, vi } from "vitest";
import { unwrap } from "@job-manager/common";
import { SourceBrokenError } from "../../../application/errors/source-broken.error.js";
import { SourceUnavailableError } from "../../../application/errors/source-unavailable.error.js";
import { SourceRegistry } from "../../../application/source.registry.js";
import { FeedSettings } from "../../../domain/feed/feed-settings.js";
import { DjinniSource } from "./djinni.source.js";

const RSS = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0"><channel><title>Djinni</title>
<item><title>Rust Developer</title><link>https://djinni.co/jobs/1-rust/</link><description>&lt;p&gt;&lt;strong&gt;Remote&lt;/strong&gt;&lt;/p&gt;&lt;ul&gt;&lt;li&gt;Rust&amp;nbsp;&amp;amp;&amp;nbsp;Tokio&lt;/li&gt;&lt;/ul&gt;</description></item>
<item><title>Empty</title><link>https://djinni.co/jobs/2-empty/</link><description>&lt;script&gt;alert(1)&lt;/script&gt;</description></item>
<item><title>Rust Developer</title><link>https://www.djinni.co/jobs/1-rust/?ref=rss</link><description>Duplicate</description></item>
<item><title>Insecure</title><link>http://djinni.co/jobs/3-insecure/</link><description>Text</description></item>
</channel></rss>`;

const settings = unwrap(
  FeedSettings.create({ keywords: ["rust", "machine learning"], excludeKeywords: ["php"] }),
);

function stubFetch(response: Response) {
  const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(response));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("DjinniSource", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("requests the RSS feed filtered by the feed keywords", async () => {
    const fetchMock = stubFetch(new Response(RSS));

    await new DjinniSource(new SourceRegistry()).parse(settings);

    const url = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(url.origin + url.pathname).toBe("https://djinni.co/jobs/rss/");
    expect(url.searchParams.get("any_of_keywords")).toBe("machine learning rust");
    expect(url.searchParams.get("exclude_keywords")).toBe("php");
  });

  it("does not send excluded keywords when there are none", async () => {
    const fetchMock = stubFetch(new Response(RSS));

    await new DjinniSource(new SourceRegistry()).parse(
      unwrap(FeedSettings.create({ keywords: ["rust"] })),
    );

    const url = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(url.searchParams.has("exclude_keywords")).toBe(false);
  });

  it("returns sanitized posts and skips invalid and duplicate items", async () => {
    stubFetch(new Response(RSS));

    const posts = unwrap(await new DjinniSource(new SourceRegistry()).parse(settings));

    expect(posts).toHaveLength(1);
    expect(posts[0]?.url.value).toBe("https://djinni.co/jobs/1-rust");
    expect(posts[0]?.position).toBe("Rust Developer");
    expect(posts[0]?.description).toBe(
      "<p><strong>Remote</strong></p><ul><li>Rust\u00A0&amp;\u00A0Tokio</li></ul>",
    );
  });

  it("reports an unavailable source on server errors", async () => {
    stubFetch(new Response("", { status: 503 }));

    const result = await new DjinniSource(new SourceRegistry()).parse(settings);

    expect(!result.isOk && result.error).toBeInstanceOf(SourceUnavailableError);
  });

  it("reports a broken source on an unexpected document", async () => {
    stubFetch(new Response("<html></html>"));

    const result = await new DjinniSource(new SourceRegistry()).parse(settings);

    expect(!result.isOk && result.error).toBeInstanceOf(SourceBrokenError);
  });
});
