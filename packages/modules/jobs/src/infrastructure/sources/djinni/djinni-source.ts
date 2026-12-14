import { z } from "zod";
import { ok } from "@job-manager/utils";
import {
  type DjinniSourceSettings,
  JobDescriptionSchema,
  JobPositionSchema,
  JobUrlSchema,
  SourceKey,
} from "@job-manager/kernel";
import type {
  CollectSourceResult,
  RejectedPost,
  Source,
} from "../../../application/ports/source.port.js";
import { JobPost } from "../../../domain/job/job-post.js";
import type { RssConnector } from "../rss/rss-connector.js";

const DjinniPostSchema = z.object({
  title: JobPositionSchema,
  link: JobUrlSchema,
  description: JobDescriptionSchema,
});

export class DjinniSource implements Source<typeof SourceKey.DJINNI> {
  readonly key = SourceKey.DJINNI;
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
      const parsed = DjinniPostSchema.safeParse(raw);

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
