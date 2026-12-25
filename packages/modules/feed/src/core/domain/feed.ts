import { err, ok, type Result } from "@job-manager/lib/result";
import { minutesToMs } from "@job-manager/lib/time";
import { AggregateRoot, type AggregateRootProps } from "@job-manager/common";
import {
  DEFAULT_FEED_INTERVAL,
  type FeedId,
  type FeedInterval,
  FeedSource,
  type SourceSettings,
  type UserId,
  Version,
} from "@job-manager/contract";
import { InvalidFeedSettingsError } from "./errors/invalid-feed-settings-error.js";
import { toFeedSource } from "./to-feed-source.js";

export interface FeedProps extends AggregateRootProps<FeedId> {
  ownerId: UserId;
  source: FeedSource;
  interval: FeedInterval;
  active: boolean;
  lastCollectedAt: Date | null;
  nextCollectionAt: Date;
}

export type CreateFeedProps = Pick<FeedProps, "id" | "ownerId"> & {
  source: Pick<FeedSource, "key" | "settings">;
  interval?: FeedInterval | undefined;
  active?: boolean | undefined;
  now: Date;
};

export type UpdateFeedProps = {
  settings?: SourceSettings | undefined;
  interval?: FeedInterval | undefined;
  active?: boolean | undefined;
};

export type FeedSnapshot = Readonly<FeedProps>;

export class Feed extends AggregateRoot<FeedId> {
  readonly #ownerId: UserId;
  #source: FeedSource;
  #interval: FeedInterval;
  #active: boolean;
  #lastCollectedAt: Date | null;
  #nextCollectionAt: Date;

  private constructor(props: FeedProps) {
    super(props);
    this.#ownerId = props.ownerId;
    this.#source = props.source;
    this.#interval = props.interval;
    this.#active = props.active;
    this.#lastCollectedAt = props.lastCollectedAt;
    this.#nextCollectionAt = props.nextCollectionAt;
  }

  static create(props: CreateFeedProps): Feed {
    return new Feed({
      id: props.id,
      ownerId: props.ownerId,
      source: toFeedSource(props.source.key, props.source.settings),
      interval: props.interval ?? DEFAULT_FEED_INTERVAL,
      active: props.active ?? true,
      lastCollectedAt: null,
      nextCollectionAt: props.now,
      version: Version.decode(0),
    });
  }

  static restore(snapshot: FeedSnapshot): Feed {
    return new Feed(snapshot);
  }

  get ownerId(): UserId {
    return this.#ownerId;
  }

  get source(): FeedSource {
    return this.#source;
  }

  get interval(): FeedInterval {
    return this.#interval;
  }

  get active(): boolean {
    return this.#active;
  }

  get lastCollectedAt(): Date | null {
    return this.#lastCollectedAt;
  }

  get nextCollectionAt(): Date {
    return this.#nextCollectionAt;
  }

  isOwnedBy(userId: UserId): boolean {
    return this.#ownerId === userId;
  }

  update(props: UpdateFeedProps): Result<void, InvalidFeedSettingsError> {
    if (props.settings !== undefined) {
      const source = FeedSource.safeParse({ ...this.#source, settings: props.settings });
      if (!source.success) return err(new InvalidFeedSettingsError({ cause: source.error }));
      this.#source = source.data;
    }
    if (props.interval !== undefined) {
      this.#interval = props.interval;
      if (this.#lastCollectedAt) {
        this.#nextCollectionAt = this.#calcNextCollectionAfter(this.#lastCollectedAt);
      }
    }
    if (props.active !== undefined) {
      this.#active = props.active;
    }
    return ok();
  }

  recordCollection(at: Date): void {
    this.#lastCollectedAt = at;
    this.#nextCollectionAt = this.#calcNextCollectionAfter(at);
  }

  toSnapshot(): FeedSnapshot {
    return Object.freeze({
      id: this.id,
      ownerId: this.#ownerId,
      source: this.#source,
      interval: this.#interval,
      active: this.#active,
      lastCollectedAt: this.#lastCollectedAt,
      nextCollectionAt: this.#nextCollectionAt,
      version: this.version,
    });
  }

  #calcNextCollectionAfter(at: Date): Date {
    return new Date(at.getTime() + minutesToMs(this.#interval));
  }
}
