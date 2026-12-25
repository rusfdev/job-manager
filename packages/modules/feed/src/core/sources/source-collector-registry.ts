import { Injectable } from "@nestjs/common";
import { err, type Result } from "@job-manager/lib/result";
import type { FeedSource, SourceKey } from "@job-manager/contract";
import type { SourceFailedError } from "../errors/source-failed-error.js";
import { UnknownSourceError } from "../errors/unknown-source-error.js";
import type { CollectedPosts, SourceCollector } from "./source-collector.js";

@Injectable()
export class SourceCollectorRegistry {
  readonly #collectors = new Map<SourceKey, SourceCollector>();

  register(collector: SourceCollector): void {
    if (this.#collectors.has(collector.key)) {
      throw new Error(`Collector for source "${collector.key}" is already registered`);
    }
    this.#collectors.set(collector.key, collector);
  }

  get(key: SourceKey): SourceCollector | undefined {
    return this.#collectors.get(key);
  }

  list(): SourceCollector[] {
    return [...this.#collectors.values()];
  }

  collect(
    source: FeedSource,
    signal?: AbortSignal,
  ): Promise<Result<CollectedPosts, SourceFailedError | UnknownSourceError>> {
    const collector = this.#collectors.get(source.key);
    if (!collector) return Promise.resolve(err(new UnknownSourceError(source.key)));
    return collector.collect(source.settings, signal);
  }
}
