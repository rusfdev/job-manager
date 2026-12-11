import { Injectable } from "@nestjs/common";
import { XMLParser } from "fast-xml-parser";
import { uniqBy } from "lodash-es";
import { z } from "zod";
import { err, ok, type Result } from "@job-manager/utils";
import {
  JobDescriptionSchema,
  JobPositionSchema,
  JobUrlSchema,
  type RssSourceSettings,
  SourceKeySchema,
  SourceType,
} from "@job-manager/kernel";
import { SourceBrokenError } from "../../../application/errors/source-broken.error.js";
import { SourceUnavailableError } from "../../../application/errors/source-unavailable.error.js";
import type { ParseSourceResult, Source } from "../../../application/ports/source.port.js";
import { SourceRegistry } from "../../../application/source.registry.js";
import { JobPost } from "../../../domain/job/job-post.js";

const RSS_URL = "https://djinni.co/jobs/rss/";

const USER_AGENT = "job-manager/1.0";

const TIMEOUT_MS = 10_000;

const RssItem = z.object({
  title: z.string(),
  link: z.string(),
  description: z.string().optional(),
});

const RssDocument = z.object({
  rss: z.object({
    channel: z.preprocess(
      (channel) => (channel === "" ? {} : channel),
      z.object({
        item: z.array(z.unknown()).default([]),
      }),
    ),
  }),
});

@Injectable()
export class DjinniSource implements Source<typeof SourceType.RSS> {
  readonly key = SourceKeySchema.parse("djinni");
  readonly type = SourceType.RSS;
  readonly name = "Djinni";

  readonly #parser = new XMLParser({
    parseTagValue: false,
    isArray: (_name, path) => path === "rss.channel.item",
  });

  constructor(registry: SourceRegistry) {
    registry.register(this);
  }

  async parse(settings: RssSourceSettings): Promise<ParseSourceResult> {
    const xml = await this.download(this.toUrl(settings));
    if (!xml.isOk) return xml;

    const items = this.read(xml.value);
    if (!items.isOk) return items;

    const posts = items.value.flatMap((item) => this.toPost(item));
    return ok(uniqBy(posts, (post) => post.url));
  }

  private toUrl(settings: RssSourceSettings): URL {
    const url = new URL(RSS_URL);
    url.searchParams.set("any_of_keywords", settings.keywords.join(" "));
    if (settings.excludeKeywords.length > 0) {
      url.searchParams.set("exclude_keywords", settings.excludeKeywords.join(" "));
    }
    return url;
  }

  private async download(
    url: URL,
  ): Promise<Result<string, SourceUnavailableError | SourceBrokenError>> {
    let response: Response;
    try {
      response = await fetch(url, {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      return err(new SourceUnavailableError({ cause: error }));
    }

    if (response.status >= 500 || response.status === 429) {
      return err(new SourceUnavailableError({ cause: response.status }));
    }
    if (!response.ok) {
      return err(new SourceBrokenError({ cause: response.status }));
    }

    try {
      return ok(await response.text());
    } catch (error) {
      return err(new SourceUnavailableError({ cause: error }));
    }
  }

  private read(xml: string): Result<unknown[], SourceBrokenError> {
    let document: unknown;
    try {
      document = this.#parser.parse(xml, true);
    } catch (error) {
      return err(new SourceBrokenError({ cause: error }));
    }

    const parsed = RssDocument.safeParse(document);
    if (!parsed.success) {
      return err(new SourceBrokenError({ cause: parsed.error }));
    }

    return ok(parsed.data.rss.channel.item);
  }

  private toPost(item: unknown): JobPost[] {
    const parsed = RssItem.safeParse(item);
    if (!parsed.success) return [];
    const { title, link, description = "" } = parsed.data;
    const url = JobUrlSchema.safeParse(link);
    const position = JobPositionSchema.safeParse(title);
    const content = JobDescriptionSchema.safeParse(description);
    if (!url.success || !position.success || !content.success) return [];
    const post = JobPost.create({
      url: url.data,
      position: position.data,
      description: content.data,
    });
    return post.isOk ? [post.value] : [];
  }
}
