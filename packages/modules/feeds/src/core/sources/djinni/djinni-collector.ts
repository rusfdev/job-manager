import { Injectable } from "@nestjs/common";
import { z } from "zod";
import { ok } from "@job-manager/lib";
import type { DjinniSettings } from "@job-manager/contracts/feeds";
import { JobDescription, JobPosition, JobUrl } from "@job-manager/contracts/jobs";
import { RssConnector } from "../rss/rss-connector.js";
import { SourceCollectorRegistry } from "../source-collector-registry.js";
import type {
  CollectSourceResult,
  ParsedPost,
  RejectedPost,
  SourceCollector,
} from "../source-collector.js";

const DjinniPost = z.object({
  title: JobPosition,
  link: JobUrl,
  description: JobDescription,
});

@Injectable()
export class DjinniCollector implements SourceCollector<"djinni"> {
  readonly key = "djinni";
  readonly #rss: RssConnector;

  constructor(rss: RssConnector, registry: SourceCollectorRegistry) {
    this.#rss = rss;
    registry.register(this);
  }

  private url(settings: DjinniSettings): URL {
    const url = new URL("https://djinni.co/jobs/rss/");
    const { keywords, excludeKeywords = [] } = settings;

    if (keywords.length > 0) {
      url.searchParams.set("any_of_keywords", keywords.join(" "));
    }

    if (excludeKeywords.length > 0) {
      url.searchParams.set("exclude_keywords", excludeKeywords.join(" "));
    }

    return url;
  }

  async collect(settings: DjinniSettings, signal?: AbortSignal): Promise<CollectSourceResult> {
    const raws = await this.#rss.fetch(this.url(settings), signal);
    if (!raws.isOk) return raws;

    const posts: ParsedPost[] = [];
    const rejected: RejectedPost[] = [];

    for (const raw of raws.value) {
      const parsed = DjinniPost.safeParse(raw);

      if (!parsed.success) {
        rejected.push({ data: raw, reason: parsed.error });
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
