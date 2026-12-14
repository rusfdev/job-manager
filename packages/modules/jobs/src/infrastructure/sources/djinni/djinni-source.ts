import { z } from "zod";
import { ok } from "@job-manager/lib";
import {
  type DjinniSourceSettings,
  JobDescription,
  JobPosition,
  JobUrl,
} from "@job-manager/contracts/jobs";
import type {
  CollectSourceResult,
  RejectedPost,
  Source,
} from "../../../application/ports/source.port.js";
import { JobPost } from "../../../domain/job/job-post.js";
import type { RssConnector } from "../rss/rss-connector.js";

const DjinniPost = z.object({
  title: JobPosition,
  link: JobUrl,
  description: JobDescription,
});

export class DjinniSource implements Source<"djinni"> {
  readonly key = "djinni";
  readonly name = "Djinni";
  readonly #rss: RssConnector;

  constructor(rss: RssConnector) {
    this.#rss = rss;
  }

  private url(settings: DjinniSourceSettings): URL {
    const url = new URL("https://djinni.co/jobs/rss/");

    if (settings.keywords.length > 0) {
      url.searchParams.set("any_of_keywords", settings.keywords.join(" "));
    }

    if (settings.excludeKeywords.length > 0) {
      url.searchParams.set("exclude_keywords", settings.excludeKeywords.join(" "));
    }

    return url;
  }

  async collect(settings: DjinniSourceSettings): Promise<CollectSourceResult> {
    const raws = await this.#rss.fetch(this.url(settings));
    if (!raws.isOk) return raws;

    const posts: JobPost[] = [];
    const rejected: RejectedPost[] = [];

    for (const raw of raws.value) {
      const parsed = DjinniPost.safeParse(raw);

      if (!parsed.success) {
        rejected.push({ raw, reason: parsed.error });
        continue;
      }

      const post = JobPost.create({
        url: parsed.data.link,
        position: parsed.data.title,
        description: parsed.data.description,
      });

      if (!post.isOk) {
        rejected.push({ raw, reason: post.error });
        continue;
      }

      posts.push(post.value);
    }

    return ok({ posts, rejected });
  }
}
