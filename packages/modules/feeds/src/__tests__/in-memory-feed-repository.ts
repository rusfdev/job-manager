import { isDeepStrictEqual } from "node:util";
import {
  AggregateVersion,
  OptimisticConcurrencyError,
  UniqueConstraintError,
} from "@job-manager/common";
import type { FeedId } from "@job-manager/contracts/feeds";
import type { FeedRepository } from "../application/ports/feed-repository.js";
import { Feed, type FeedSnapshot } from "../domain/feed.js";

export class InMemoryFeedRepository implements FeedRepository {
  readonly #rows = new Map<FeedId, FeedSnapshot>();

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
    return Promise.resolve();
  }

  findIdsDueForCollection(now: Date): Promise<FeedId[]> {
    const ids = [...this.#rows.values()]
      .filter((row) => row.active && row.nextCollectionAt <= now)
      .map((row) => row.id);
    return Promise.resolve(ids);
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
