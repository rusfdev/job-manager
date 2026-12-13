import type { HttpClient } from "@nestjs/http-client";
import { XMLParser } from "fast-xml-parser";
import { SyntaxValidator } from "fast-xml-validator";
import { z } from "zod";
import { err, ok, type Result } from "@job-manager/utils";
import {
  JobDescriptionSchema,
  JobPositionSchema,
  JobUrlSchema,
  type RssSourceSettings,
  type SourceKey,
  SourceType,
} from "@job-manager/kernel";
import { SourceFailedError } from "../../../application/errors/source-failed.error.js";
import type { CollectSourceResult, Source } from "../../../application/ports/source.port.js";
import { JobPost } from "../../../domain/job/job-post.js";

const RssItemSchema = z
  .object({
    title: JobPositionSchema,
    link: JobUrlSchema,
    description: JobDescriptionSchema,
  })
  .transform(({ title, link, description }) => {
    return JobPost.create({
      url: link,
      position: title,
      description,
    });
  });

const RssFeedSchema = z
  .object({
    rss: z.object({
      channel: z.object({
        // oxlint-disable-next-line unicorn/prefer-top-level-await
        item: z.array(RssItemSchema.nullable().catch(null)).default([]),
      }),
    }),
  })
  .transform((feed): JobPost[] => {
    return feed.rss.channel.item
      .filter((post) => post !== null && post.isOk)
      .map((post) => post.value);
  });

export abstract class RssSource implements Source<typeof SourceType.RSS> {
  readonly type = SourceType.RSS;
  readonly #http: HttpClient;
  readonly #parser: XMLParser;
  readonly #validator: SyntaxValidator;

  abstract readonly key: SourceKey;
  abstract readonly name: string;

  constructor(http: HttpClient) {
    this.#http = http;
    this.#parser = new XMLParser({
      parseTagValue: false,
      isArray: (_name, path) => path === "rss.channel.item",
    });
    this.#validator = new SyntaxValidator();
  }

  protected abstract url(settings: RssSourceSettings): URL;

  async collect(settings: RssSourceSettings): Promise<CollectSourceResult> {
    const xml = await this.download(this.url(settings));
    if (!xml.isOk) return xml;

    try {
      this.#validator.validate(xml.value);
      const document = this.#parser.parse(xml.value);
      const posts = RssFeedSchema.parse(document);
      return ok(posts);
    } catch (error) {
      return err(new SourceFailedError({ cause: error }));
    }
  }

  private async download(url: URL): Promise<Result<string, SourceFailedError>> {
    try {
      const response = await this.#http.get(url.href, {
        responseType: "text",
        throwOnHttpError: true,
      });
      return ok(response.data);
    } catch (error) {
      return err(new SourceFailedError({ cause: error }));
    }
  }
}
