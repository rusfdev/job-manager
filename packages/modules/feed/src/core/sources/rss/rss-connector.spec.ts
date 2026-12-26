import { HttpClient } from "@nestjs/http-client";
import { assert, describe, expect, it, vi } from "vitest";
import { SourceFailedError } from "../../errors/source-failed-error.js";
import { RssConnector } from "./rss-connector.js";

const RSS_URL = new URL("https://example.com/rss");

function setup() {
  const fetch = vi.fn<typeof globalThis.fetch>();
  const connector = new RssConnector(new HttpClient({ fetch, retry: false }));
  return { fetch, connector };
}

describe("RssConnector", () => {
  it("returns the items of the channel with their values as text", async () => {
    const { fetch, connector } = setup();
    fetch.mockResolvedValue(
      new Response(`
        <rss>
          <channel>
            <title>Jobs</title>
            <item>
              <title>Rust Developer</title>
              <guid>007</guid>
              <category>backend</category>
              <category>rust</category>
            </item>
            <item>
              <title>Go Developer</title>
            </item>
          </channel>
        </rss>
      `),
    );

    const result = await connector.fetch(RSS_URL);

    assert(result.isOk);
    expect(result.value).toEqual([
      { title: "Rust Developer", guid: "007", category: ["backend", "rust"] },
      { title: "Go Developer" },
    ]);
  });

  it("returns a single item as a list", async () => {
    const { fetch, connector } = setup();
    fetch.mockResolvedValue(
      new Response("<rss><channel><item><title>Rust Developer</title></item></channel></rss>"),
    );

    const result = await connector.fetch(RSS_URL);

    assert(result.isOk);
    expect(result.value).toEqual([{ title: "Rust Developer" }]);
  });

  it.each(["<rss><channel><title>Jobs</title></channel></rss>", "<rss><channel></channel></rss>"])(
    "returns an empty list for a channel without items: %s",
    async (xml) => {
      const { fetch, connector } = setup();
      fetch.mockResolvedValue(new Response(xml));

      const result = await connector.fetch(RSS_URL);

      assert(result.isOk);
      expect(result.value).toEqual([]);
    },
  );

  it("returns SourceFailedError when the request fails", async () => {
    const { fetch, connector } = setup();
    fetch.mockRejectedValue(new TypeError("fetch failed"));

    const result = await connector.fetch(RSS_URL);

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(SourceFailedError);
  });

  it.each([
    { problem: "is not rss", body: "<html><body></body></html>" },
    {
      problem: "is cut off",
      body: "<rss><channel><item><title>Rust Developer</title></item><item><title>Go",
    },
  ])("returns SourceFailedError when the response $problem", async ({ body }) => {
    const { fetch, connector } = setup();
    fetch.mockResolvedValue(new Response(body));

    const result = await connector.fetch(RSS_URL);

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(SourceFailedError);
  });
});
