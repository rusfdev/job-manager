import { isDeepStrictEqual } from "node:util";
import {
  AggregateVersion,
  OptimisticConcurrencyError,
  UniqueConstraintError,
} from "@job-manager/common";
import type { FeedId } from "@job-manager/contracts/feeds";
import { Feed, type FeedSnapshot } from "../domain/feed.aggregate.js";
import type { FeedRepository } from "../domain/feed.repository.js";

export class InMemoryFeedRepository implements FeedRepository {
  readonly #rows = new Map<FeedId, FeedSnapshot>();
  readonly #lastCollectedAt = new Map<FeedId, Date>();

  findById(id: FeedId): Promise<Feed | null> {
    const row = this.#rows.get(id);
    return Promise.resolve(row ? Feed.restore(row) : null);
  }

  save(feed: Feed): Promise<void> {
    const snapshot = feed.toSnapshot();
    const stored = this.#rows.get(snapshot.id);

    if (!feed.isNew && stored?.version !== snapshot.version) {
      return Promise.reject(new OptimisticConcurrencyError());
    }
    if ((feed.isNew && stored) || this.#hasDuplicateOf(snapshot)) {
      return Promise.reject(new UniqueConstraintError());
    }

    this.#rows.set(snapshot.id, {
      ...snapshot,
      version: AggregateVersion.decode(snapshot.version + 1),
    });
    return Promise.resolve();
  }

  delete(id: FeedId): Promise<void> {
    this.#rows.delete(id);
    this.#lastCollectedAt.delete(id);
    return Promise.resolve();
  }

  recordCollection(id: FeedId, at: Date): Promise<void> {
    if (this.#rows.has(id)) this.#lastCollectedAt.set(id, at);
    return Promise.resolve();
  }

  lastCollectedAtOf(id: FeedId): Date | null {
    return this.#lastCollectedAt.get(id) ?? null;
  }

  #hasDuplicateOf(snapshot: FeedSnapshot): boolean {
    return [...this.#rows.values()].some(
      (row) =>
        row.id !== snapshot.id &&
        row.ownerId === snapshot.ownerId &&
        row.sourceKey === snapshot.sourceKey &&
        isDeepStrictEqual(row.settings, snapshot.settings),
    );
  }
}
