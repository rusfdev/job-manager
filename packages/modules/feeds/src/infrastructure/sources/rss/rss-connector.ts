import { Injectable } from "@nestjs/common";
import { HttpClient } from "@nestjs/http-client";
import { XMLParser } from "fast-xml-parser";
import { SyntaxValidator } from "fast-xml-validator";
import { z } from "zod";
import { err, ok, type Result } from "@job-manager/lib";
import { SourceFailedError } from "../../../application/errors/source-failed-error.js";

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
export class RssConnector {
  readonly #http: HttpClient;
  readonly #parser: XMLParser;
  readonly #validator: SyntaxValidator;

  constructor(http: HttpClient) {
    this.#http = http;
    this.#parser = new XMLParser({
      parseTagValue: false,
      isArray: (_name, path) => path === "rss.channel.item",
    });
    this.#validator = new SyntaxValidator();
  }

  async fetch(url: URL, signal?: AbortSignal): Promise<Result<unknown[], SourceFailedError>> {
    const xml = await this.download(url, signal);
    if (!xml.isOk) return xml;

    try {
      this.#validator.validate(xml.value);
      const document = RssDocument.parse(this.#parser.parse(xml.value));
      return ok(document.rss.channel.item);
    } catch (error) {
      return err(new SourceFailedError({ cause: error }));
    }
  }

  private async download(
    url: URL,
    signal: AbortSignal | undefined,
  ): Promise<Result<string, SourceFailedError>> {
    try {
      const response = await this.#http.get(url.href, {
        responseType: "text",
        throwOnHttpError: true,
        ...(signal ? { signal } : {}),
      });
      return ok(response.data);
    } catch (error) {
      return err(new SourceFailedError({ cause: error }));
    }
  }
}
