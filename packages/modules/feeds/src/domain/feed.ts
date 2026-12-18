import { err, ok, type Result } from "@job-manager/lib";
import { AggregateRoot, type AggregateRootProps, AggregateVersion } from "@job-manager/common";
import {
  DEFAULT_FEED_INTERVAL,
  type FeedId,
  type FeedInterval,
  type RawSourceSettingsOf,
  SOURCE_SETTINGS,
  type SourceKey,
  type SourceSettingsOf,
} from "@job-manager/contracts/feeds";
import type { UserId } from "@job-manager/contracts/users";
import { InvalidFeedSettingsError } from "./errors/invalid-feed-settings-error.js";

const MINUTE_MS = 60_000;

export interface FeedProps<K extends SourceKey = SourceKey> extends AggregateRootProps<FeedId> {
  ownerId: UserId;
  sourceKey: K;
  settings: SourceSettingsOf<K>;
  interval: FeedInterval;
  active: boolean;
  lastCollectedAt: Date | null;
  nextCollectionAt: Date;
}

export type CreateFeedProps<K extends SourceKey = SourceKey> = Pick<
  FeedProps<K>,
  "id" | "ownerId" | "sourceKey"
> & {
  settings: RawSourceSettingsOf<K>;
  interval?: FeedInterval | undefined;
  active?: boolean | undefined;
  now: Date;
};

export type UpdateFeedProps<K extends SourceKey = SourceKey> = {
  settings?: RawSourceSettingsOf<K> | undefined;
  interval?: FeedInterval | undefined;
  active?: boolean | undefined;
};

export type FeedSnapshot<K extends SourceKey = SourceKey> = Readonly<FeedProps<K>>;

export class Feed<K extends SourceKey = SourceKey> extends AggregateRoot<FeedId> {
  readonly #ownerId: UserId;
  readonly #sourceKey: K;
  #settings: SourceSettingsOf<K>;
  #interval: FeedInterval;
  #active: boolean;
  #lastCollectedAt: Date | null;
  #nextCollectionAt: Date;

  private constructor(props: FeedProps<K>) {
    super(props);
    this.#ownerId = props.ownerId;
    this.#sourceKey = props.sourceKey;
    this.#settings = props.settings;
    this.#interval = props.interval;
    this.#active = props.active;
    this.#lastCollectedAt = props.lastCollectedAt;
    this.#nextCollectionAt = props.nextCollectionAt;
  }

  static parseSettings<K extends SourceKey>(
    sourceKey: K,
    raw: RawSourceSettingsOf<K>,
  ): Result<SourceSettingsOf<K>, InvalidFeedSettingsError> {
    const parsed = SOURCE_SETTINGS[sourceKey].settings.safeParse(raw);
    if (!parsed.success) return err(new InvalidFeedSettingsError({ cause: parsed.error }));
    return ok(parsed.data as SourceSettingsOf<K>);
  }

  static create<K extends SourceKey>(
    props: CreateFeedProps<K>,
  ): Result<Feed<K>, InvalidFeedSettingsError> {
    const settings = Feed.parseSettings(props.sourceKey, props.settings);
    if (!settings.isOk) return settings;

    const feed = new Feed({
      id: props.id,
      ownerId: props.ownerId,
      sourceKey: props.sourceKey,
      settings: settings.value,
      interval: props.interval ?? DEFAULT_FEED_INTERVAL,
      active: props.active ?? true,
      lastCollectedAt: null,
      nextCollectionAt: props.now,
      version: AggregateVersion.decode(0),
    });

    return ok(feed);
  }

  static restore<K extends SourceKey>(snapshot: FeedSnapshot<K>): Feed<K> {
    return new Feed(snapshot);
  }

  get ownerId(): UserId {
    return this.#ownerId;
  }

  get sourceKey(): K {
    return this.#sourceKey;
  }

  get settings(): SourceSettingsOf<K> {
    return this.#settings;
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

  update(props: UpdateFeedProps<K>): Result<void, InvalidFeedSettingsError> {
    if (props.settings !== undefined) {
      const settings = Feed.parseSettings(this.#sourceKey, props.settings);
      if (!settings.isOk) return settings;
      this.#settings = settings.value;
    }
    if (props.interval !== undefined) {
      this.#interval = props.interval;
      if (this.#lastCollectedAt)
        this.#nextCollectionAt = this.#nextCollectionAfter(this.#lastCollectedAt);
    }
    if (props.active !== undefined) this.#active = props.active;
    return ok();
  }

  recordCollection(at: Date): void {
    this.#lastCollectedAt = at;
    this.#nextCollectionAt = this.#nextCollectionAfter(at);
  }

  toSnapshot(): FeedSnapshot<K> {
    return Object.freeze({
      id: this.id,
      ownerId: this.#ownerId,
      sourceKey: this.#sourceKey,
      settings: this.#settings,
      interval: this.#interval,
      active: this.#active,
      lastCollectedAt: this.#lastCollectedAt,
      nextCollectionAt: this.#nextCollectionAt,
      version: this.version,
    });
  }

  #nextCollectionAfter(at: Date): Date {
    return new Date(at.getTime() + this.#interval * MINUTE_MS);
  }
}
