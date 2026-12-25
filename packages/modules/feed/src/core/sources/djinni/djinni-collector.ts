import { Injectable } from "@nestjs/common";
import { z } from "zod";
import { ok } from "@job-manager/lib/result";
import {
  type SourceSettingsOf,
  VacancyDescription,
  VacancyPosition,
  VacancyUrl,
} from "@job-manager/contract";
import { RssConnector } from "../rss/rss-connector.js";
import { SourceCollectorRegistry } from "../source-collector-registry.js";
import type {
  CollectSourceResult,
  ParsedPost,
  RejectedPost,
  SourceCollector,
} from "../source-collector.js";

const DjinniPost = z.object({
  title: VacancyPosition,
  link: VacancyUrl,
  description: VacancyDescription,
});

@Injectable()
export class DjinniCollector implements SourceCollector<"djinni"> {
  readonly key = "djinni";
  readonly #rss: RssConnector;

  constructor(rss: RssConnector, registry: SourceCollectorRegistry) {
    this.#rss = rss;
    registry.register(this);
  }

  private url(settings: SourceSettingsOf<"djinni">): URL {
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

  async collect(
    settings: SourceSettingsOf<"djinni">,
    signal?: AbortSignal,
  ): Promise<CollectSourceResult> {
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
