import { HttpClient } from "@nestjs/http-client";
import { describe, expect, it } from "vitest";
import { err, ok, unwrap } from "@job-manager/utils";
import {
  JobDescriptionSchema,
  JobPositionSchema,
  JobUrlSchema,
  RssSourceSettingsSchema,
  SourceKeySchema,
} from "@job-manager/kernel";
import { SourceFailedError } from "../../../application/errors/source-failed.error.js";
import { JobPost } from "../../../domain/job/job-post.js";
import { RssSource } from "./rss-source.js";

type RssItem = {
  link?: string;
  title?: string;
  description?: string;
};

const SETTINGS = RssSourceSettingsSchema.parse({
  keywords: ["rust"],
});

const RSS_ITEMS: RssItem[] = [
  {
    link: "https://djinni.co/jobs/1-rust",
    title: "Rust Developer",
    description: "Remote, full-time",
  },
  {
    link: "https://djinni.co/jobs/2-go",
    title: "Go Developer",
    description: "Office, full-time",
  },
  {
    link: "https://djinni.co/jobs/1-rust",
    title: "Rust Developer",
    description: "Remote, full-time",
  },
  {
    link: "",
    title: "",
    description: "",
  },
  {
    link: "http://djinni.co/jobs/3-php",
    title: "PHP Developer",
    description: "Remote, full-time",
  },
  {
    link: "not a url",
    title: "Kotlin Developer",
    description: "Office, full-time",
  },
  {
    link: "https://djinni.co/jobs/4-java",
    title: "Java Developer",
    description: "Remote",
  },
  {
    title: "Scala Developer",
    description: "Remote, full-time",
  },
  {
    link: "https://djinni.co/jobs/6-ruby",
    title: "Ruby Developer",
  },
  {},
  {
    link: "https://djinni.co/jobs/5-python",
    title: "Python Developer",
    description: "Office, part-time",
  },
  {
    link: "http://djinni.co/jobs/3-php",
    title: "PHP Developer",
    description: "Remote, full-time",
  },
  {
    link: "https://djinni.co/jobs/2-go",
    title: "Go Developer",
    description: "Office, full-time",
  },
  {
    title: "Scala Developer",
    description: "Remote, full-time",
  },
  {},
  {
    link: "https://djinni.co/jobs/5-python",
    title: "Python Developer",
    description: "Office, part-time",
  },
];

const JOB_POSTS = ((): JobPost[] => {
  const posts: JobPost[] = [];

  for (const item of RSS_ITEMS) {
    const url = JobUrlSchema.safeParse(item.link);
    const position = JobPositionSchema.safeParse(item.title);
    const description = JobDescriptionSchema.safeParse(item.description);
    if (!url.success || !position.success || !description.success) continue;

    const post = JobPost.create({
      url: url.data,
      position: position.data,
      description: description.data,
    });

    if (post.isOk) posts.push(post.value);
  }

  return posts;
})();

class TestRssSource extends RssSource {
  readonly key = SourceKeySchema.parse("test");
  readonly name = "Test";

  protected url(): URL {
    return new URL("https://example.com/rss");
  }
}

function isEqualPosts(actual: JobPost[], expected: JobPost[]): boolean {
  if (actual.length !== expected.length) return false;

  return actual.every((post, index) => {
    const other = expected[index];
    return other !== undefined && post.equals(other);
  });
}

function createRss(items: RssItem[]): string {
  const xml = items.map((item) => {
    const tags = Object.entries(item).map(([tag, value]) => `<${tag}>${value}</${tag}>`);
    return `<item>${tags.join("")}</item>`;
  });

  return `
    <rss version="2.0">
      <channel>
        <title>Jobs</title>${xml.join("")}
      </channel>
    </rss>
  `;
}

function createSource(rss: string): TestRssSource {
  const fetch: typeof globalThis.fetch = () => Promise.resolve(new Response(rss));
  const http = new HttpClient({ fetch, retry: false });
  return new TestRssSource(http);
}

function createFailedSource(): TestRssSource {
  const http = new HttpClient({
    fetch: () => Promise.reject(new TypeError("fetch failed")),
    retry: false,
  });
  return new TestRssSource(http);
}

describe("RssSource", () => {
  it("returns empty result when the channel is empty", async () => {
    const source = createSource(createRss([]));
    const result = await source.collect(SETTINGS);
    expect(result).toEqual(ok([]));
  });

  it("returns valid posts of the channel as they are and skips invalid ones", async () => {
    const source = createSource(createRss(RSS_ITEMS));
    const result = await source.collect(SETTINGS);
    expect(isEqualPosts(unwrap(result), JOB_POSTS)).toBe(true);
  });

  it("fails when the channel is not valid RSS", async () => {
    const source = createSource("Invalid rss string response string");
    const result = await source.collect(SETTINGS);
    expect(result).toEqual(err(expect.any(SourceFailedError)));
  });

  it("fails when the source does not respond", async () => {
    const source = createFailedSource();
    const result = await source.collect(SETTINGS);
    expect(result).toEqual(err(expect.any(SourceFailedError)));
  });
});
