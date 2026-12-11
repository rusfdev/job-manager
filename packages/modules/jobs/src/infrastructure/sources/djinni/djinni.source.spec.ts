import { afterEach, describe, expect, it, vi } from "vitest";
import { err, unwrap } from "@job-manager/utils";
import { RssSourceSettingsSchema } from "@job-manager/kernel";
import { SourceBrokenError } from "../../../application/errors/source-broken.error.js";
import { SourceUnavailableError } from "../../../application/errors/source-unavailable.error.js";
import { SourceRegistry } from "../../../application/source.registry.js";
import type { JobPost } from "../../../domain/job/job-post.js";
import { DjinniSource } from "./djinni.source.js";

type Job = {
  title?: string | undefined;
  link?: string | undefined;
  description?: string | undefined;
};

type Post = {
  position: string;
  url: string;
  description: string;
};

const SETTINGS = RssSourceSettingsSchema.parse({
  keywords: ["rust"],
});

const JOBS = {
  rust: {
    title: "Rust Developer",
    link: "https://djinni.co/jobs/1-rust",
    description: "Remote, full-time",
  },
  rustUnderAnotherLink: {
    title: "Rust Developer",
    link: "https://www.djinni.co/jobs/1-rust/?ref=rss",
    description: "Remote, full-time",
  },
  rustWithHtml: {
    title: "Rust Developer",
    link: "https://djinni.co/jobs/1-rust",
    description: "&lt;p&gt;Remote &amp;amp; office&lt;/p&gt;&lt;script&gt;alert(1)&lt;/script&gt;",
  },
  go: {
    title: "Go Developer",
    link: "https://djinni.co/jobs/2-go",
    description: "Office, full-time",
  },
} satisfies Record<string, Job>;

const INVALID_JOBS = {
  "without a link": {
    title: "Rust Developer",
    description: "Remote, full-time",
  },
  "without a title": {
    link: "https://djinni.co/jobs/1-rust",
    description: "Remote, full-time",
  },
  "with an invalid link": {
    title: "Rust Developer",
    link: "not a url",
    description: "Remote, full-time",
  },
  "with an insecure link": {
    title: "Rust Developer",
    link: "http://djinni.co/jobs/1-rust",
    description: "Remote, full-time",
  },
  "without a description": {
    title: "Rust Developer",
    link: "https://djinni.co/jobs/1-rust",
  },
  "with a description that has no content": {
    title: "Rust Developer",
    link: "https://djinni.co/jobs/1-rust",
    description: "&lt;script&gt;alert(1)&lt;/script&gt;",
  },
} satisfies Record<string, Job>;

const POSTS = {
  rust: {
    position: "Rust Developer",
    url: "https://djinni.co/jobs/1-rust",
    description: "Remote, full-time",
  },
  rustWithHtml: {
    position: "Rust Developer",
    url: "https://djinni.co/jobs/1-rust",
    description: "<p>Remote &amp; office</p>",
  },
  go: {
    position: "Go Developer",
    url: "https://djinni.co/jobs/2-go",
    description: "Office, full-time",
  },
} satisfies Record<string, Post>;

const RESPONSES = {
  emptyChannel: '<rss version="2.0"><channel></channel></rss>',
  notRss: "<html></html>",
  malformedXml: "<rss><channel>",
};

const NETWORK_ERRORS = {
  offline: new TypeError("fetch failed"),
  timeout: new DOMException("The operation timed out.", "TimeoutError"),
};

const element = (name: string, value: string | undefined): string =>
  value === undefined ? "" : `<${name}>${value}</${name}>`;

const item = ({ title, link, description }: Job): string =>
  `<item>${element("title", title)}${element("link", link)}${element("description", description)}</item>`;

const feed = (...jobs: Job[]): string =>
  `<rss version="2.0"><channel><title>Djinni</title>${jobs.map((job) => item(job)).join("")}</channel></rss>`;

const toPost = ({ position, url, description }: JobPost): Post => ({
  position,
  url,
  description,
});

const source = new DjinniSource(new SourceRegistry());

function djinniResponds(response: Response) {
  return vi.spyOn(globalThis, "fetch").mockResolvedValue(response);
}

function djinniFails(error: unknown) {
  return vi.spyOn(globalThis, "fetch").mockRejectedValue(error);
}

async function postsFor(...jobs: Job[]): Promise<Post[]> {
  djinniResponds(new Response(feed(...jobs)));
  return unwrap(await source.parse(SETTINGS)).map((post) => toPost(post));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("DjinniSource posts", () => {
  it("returns a post for each job", async () => {
    const posts = await postsFor(JOBS.rust, JOBS.go);
    expect(posts).toEqual([POSTS.rust, POSTS.go]);
  });

  it("returns nothing when there are no jobs", async () => {
    const posts = await postsFor();
    expect(posts).toEqual([]);
  });

  it("returns nothing when the channel is empty", async () => {
    djinniResponds(new Response(RESPONSES.emptyChannel));

    const posts = unwrap(await source.parse(SETTINGS));

    expect(posts).toEqual([]);
  });

  it("returns the description as safe HTML", async () => {
    const posts = await postsFor(JOBS.rustWithHtml);
    expect(posts).toEqual([POSTS.rustWithHtml]);
  });

  it("returns a job listed under different links to it once", async () => {
    const posts = await postsFor(JOBS.rust, JOBS.rustUnderAnotherLink);
    expect(posts).toEqual([POSTS.rust]);
  });

  it.each(Object.entries(INVALID_JOBS))(
    "skips a job %s and keeps the others",
    async (_name, job) => {
      const posts = await postsFor(job, JOBS.go);
      expect(posts).toEqual([POSTS.go]);
    },
  );
});

describe("DjinniSource errors", () => {
  it("reports Djinni unavailable when the network fails", async () => {
    djinniFails(NETWORK_ERRORS.offline);

    const result = await source.parse(SETTINGS);

    expect(result).toEqual(err(expect.any(SourceUnavailableError)));
  });

  it("reports Djinni unavailable when it does not respond in time", async () => {
    djinniFails(NETWORK_ERRORS.timeout);

    const result = await source.parse(SETTINGS);

    expect(result).toEqual(err(expect.any(SourceUnavailableError)));
  });

  it("reports Djinni unavailable when the response breaks off", async () => {
    const body = new ReadableStream({
      start(controller) {
        controller.error(new TypeError("terminated"));
      },
    });
    djinniResponds(new Response(body));

    const result = await source.parse(SETTINGS);

    expect(result).toEqual(err(expect.any(SourceUnavailableError)));
  });

  it("reports Djinni unavailable when it fails", async () => {
    djinniResponds(new Response("", { status: 503 }));

    const result = await source.parse(SETTINGS);

    expect(result).toEqual(err(expect.any(SourceUnavailableError)));
  });

  it("reports Djinni unavailable when it limits requests", async () => {
    djinniResponds(new Response("", { status: 429 }));

    const result = await source.parse(SETTINGS);

    expect(result).toEqual(err(expect.any(SourceUnavailableError)));
  });

  it("reports Djinni broken when it rejects the request", async () => {
    djinniResponds(new Response("", { status: 404 }));

    const result = await source.parse(SETTINGS);

    expect(result).toEqual(err(expect.any(SourceBrokenError)));
  });

  it("reports Djinni broken when the response is not RSS", async () => {
    djinniResponds(new Response(RESPONSES.notRss));

    const result = await source.parse(SETTINGS);

    expect(result).toEqual(err(expect.any(SourceBrokenError)));
  });

  it("reports Djinni broken when the response is malformed XML", async () => {
    djinniResponds(new Response(RESPONSES.malformedXml));

    const result = await source.parse(SETTINGS);

    expect(result).toEqual(err(expect.any(SourceBrokenError)));
  });
});
