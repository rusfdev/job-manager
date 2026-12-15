import { generateId } from "@job-manager/lib";
import { AggregateRoot, type AggregateRootProps } from "@job-manager/common";
import {
  DEFAULT_FEED_INTERVAL,
  type FeedId,
  type FeedInterval,
  type SourceKey,
  type SourceSettingsOf,
} from "@job-manager/contracts/feeds";
import type { UserId } from "@job-manager/contracts/users";

export interface FeedSnapshot<K extends SourceKey = SourceKey> extends AggregateRootProps<FeedId> {
  ownerId: UserId;
  sourceKey: K;
  settings: SourceSettingsOf<K>;
  interval: FeedInterval;
  active: boolean;
  lastCollectedAt: Date | null;
}

export type CreateFeedProps<K extends SourceKey> = Pick<
  FeedSnapshot<K>,
  "ownerId" | "sourceKey" | "settings"
> & {
  interval?: FeedInterval | undefined;
  active?: boolean | undefined;
};

export type UpdateFeedProps<K extends SourceKey> = {
  settings?: SourceSettingsOf<K> | undefined;
  interval?: FeedInterval | undefined;
  active?: boolean | undefined;
};

export class Feed<TSourceKey extends SourceKey = SourceKey> extends AggregateRoot<FeedId> {
  readonly #ownerId: UserId;
  readonly #sourceKey: TSourceKey;
  #settings: SourceSettingsOf<TSourceKey>;
  #interval: FeedInterval;
  #active: boolean;
  readonly #lastCollectedAt: Date | null;

  private constructor(snapshot: FeedSnapshot<TSourceKey>) {
    super(snapshot);
    this.#ownerId = snapshot.ownerId;
    this.#sourceKey = snapshot.sourceKey;
    this.#settings = snapshot.settings;
    this.#interval = snapshot.interval;
    this.#active = snapshot.active;
    this.#lastCollectedAt = snapshot.lastCollectedAt;
  }

  static create<K extends SourceKey>(props: CreateFeedProps<K>): Feed<K> {
    return new Feed({
      ownerId: props.ownerId,
      sourceKey: props.sourceKey,
      settings: props.settings,
      interval: props.interval ?? DEFAULT_FEED_INTERVAL,
      active: props.active ?? true,
      id: generateId(),
      lastCollectedAt: null,
      version: 0,
    });
  }

  static restore<K extends SourceKey>(snapshot: FeedSnapshot<K>): Feed<K> {
    return new Feed(snapshot);
  }

  get ownerId(): UserId {
    return this.#ownerId;
  }

  get sourceKey(): TSourceKey {
    return this.#sourceKey;
  }

  get settings(): SourceSettingsOf<TSourceKey> {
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

  isOwnedBy(userId: UserId): boolean {
    return this.#ownerId === userId;
  }

  update(props: UpdateFeedProps<TSourceKey>): void {
    if (props.settings !== undefined) this.#settings = props.settings;
    if (props.interval !== undefined) this.#interval = props.interval;
    if (props.active !== undefined) this.#active = props.active;
  }

  toSnapshot(): FeedSnapshot<TSourceKey> {
    return {
      id: this.id,
      ownerId: this.#ownerId,
      sourceKey: this.#sourceKey,
      settings: this.#settings,
      interval: this.#interval,
      active: this.#active,
      lastCollectedAt: this.#lastCollectedAt,
      version: this.version,
    };
  }
}
