import { compact, isEqual, sortBy, uniq } from "lodash-es";
import { err, ok, type Result } from "@job-manager/utils";
import { ValueObject } from "@job-manager/kernel";
import { InvalidFeedSettingsError } from "./errors/invalid-feed-settings.error.js";

export type CreateFeedSettingsProps = {
  keywords: string[];
  excludeKeywords?: string[];
};

export class FeedSettings extends ValueObject {
  readonly #keywords: readonly string[];
  readonly #excludeKeywords: readonly string[];

  private constructor(keywords: readonly string[], excludeKeywords: readonly string[]) {
    super();
    this.#keywords = keywords;
    this.#excludeKeywords = excludeKeywords;
  }

  static create({
    keywords,
    excludeKeywords = [],
  }: CreateFeedSettingsProps): Result<FeedSettings, InvalidFeedSettingsError> {
    const normalizedKeywords = FeedSettings.normalize(keywords);
    if (normalizedKeywords.length === 0) {
      return err(new InvalidFeedSettingsError());
    }
    return ok(new FeedSettings(normalizedKeywords, FeedSettings.normalize(excludeKeywords)));
  }

  private static normalize(words: readonly string[]): readonly string[] {
    return Object.freeze(sortBy(uniq(compact(words.map((word) => word.trim().toLowerCase())))));
  }

  get keywords(): string[] {
    return [...this.#keywords];
  }

  get excludeKeywords(): string[] {
    return [...this.#excludeKeywords];
  }

  equals(other: FeedSettings): boolean {
    return (
      isEqual(this.#keywords, other.#keywords) &&
      isEqual(this.#excludeKeywords, other.#excludeKeywords)
    );
  }
}
