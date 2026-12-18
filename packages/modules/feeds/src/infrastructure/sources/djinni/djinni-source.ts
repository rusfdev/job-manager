import { Injectable } from "@nestjs/common";
import { z } from "zod";
import { ok } from "@job-manager/lib";
import type { DjinniSettings } from "@job-manager/contracts/feeds";
import { JobDescription, JobPosition, JobUrl } from "@job-manager/contracts/jobs";
import type {
  CollectSourceResult,
  RejectedPost,
  Source,
  SourcePost,
} from "../../../application/ports/source.js";
import { RssConnector } from "../rss/rss-connector.js";

const DjinniPost = z.object({
  title: JobPosition,
  link: JobUrl,
  description: JobDescription,
});

@Injectable()
export class DjinniSource implements Source<"djinni"> {
  readonly key = "djinni";
  readonly name = "Djinni";
  readonly #rss: RssConnector;

  constructor(rss: RssConnector) {
    this.#rss = rss;
  }

  private url(settings: DjinniSettings): URL {
    const url = new URL("https://djinni.co/jobs/rss/");

    if (settings.keywords.length > 0) {
      url.searchParams.set("any_of_keywords", settings.keywords.join(" "));
    }

    if (settings.excludeKeywords.length > 0) {
      url.searchParams.set("exclude_keywords", settings.excludeKeywords.join(" "));
    }

    return url;
  }

  async collect(settings: DjinniSettings, signal?: AbortSignal): Promise<CollectSourceResult> {
    const raws = await this.#rss.fetch(this.url(settings), signal);
    if (!raws.isOk) return raws;

    const posts: SourcePost[] = [];
    const rejected: RejectedPost[] = [];

    for (const raw of raws.value) {
      const parsed = DjinniPost.safeParse(raw);

      if (!parsed.success) {
        rejected.push({ raw, reason: parsed.error });
        continue;
      }

      posts.push({
        url: parsed.data.link,
        position: parsed.data.title,
        description: parsed.data.description,
      });
    }

    return ok({ posts, rejected });
  }
}
