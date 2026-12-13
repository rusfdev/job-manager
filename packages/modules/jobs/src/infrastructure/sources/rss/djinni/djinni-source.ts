import { type RssSourceSettings, SourceKeySchema } from "@job-manager/kernel";
import { RssSource } from "../rss-source.js";

export class DjinniSource extends RssSource {
  readonly key = SourceKeySchema.parse("djinni");
  readonly name = "Djinni";

  protected url(settings: RssSourceSettings): URL {
    const url = new URL("https://djinni.co/jobs/rss/");

    if (settings.keywords.length > 0) {
      url.searchParams.set("any_of_keywords", settings.keywords.join(" "));
    }

    if (settings.excludeKeywords.length > 0) {
      url.searchParams.set("exclude_keywords", settings.excludeKeywords.join(" "));
    }

    return url;
  }
}
