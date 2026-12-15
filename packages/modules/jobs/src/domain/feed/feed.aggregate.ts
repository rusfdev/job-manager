import { generateId } from "@job-manager/lib";
import { AggregateRoot, type AggregateRootProps } from "@job-manager/common";
import type { FeedId, SourceKey, SourceSettingsOf } from "@job-manager/contracts/jobs";
import type { UserId } from "@job-manager/contracts/users";

interface FeedProps<K extends SourceKey> extends AggregateRootProps<FeedId> {
  ownerId: UserId;
  sourceKey: K;
  settings: SourceSettingsOf<K>;
  active: boolean;
}

export type CreateFeedProps<K extends SourceKey> = Pick<
  FeedProps<K>,
  "ownerId" | "sourceKey" | "settings"
>;

export type RestoreFeedProps<K extends SourceKey> = FeedProps<K>;

export class Feed<TSourceKey extends SourceKey = SourceKey> extends AggregateRoot<FeedId> {
  readonly #ownerId: UserId;
  readonly #sourceKey: TSourceKey;
  readonly #settings: SourceSettingsOf<TSourceKey>;
  readonly #active: boolean;

  private constructor(props: FeedProps<TSourceKey>) {
    super(props);
    this.#ownerId = props.ownerId;
    this.#sourceKey = props.sourceKey;
    this.#settings = props.settings;
    this.#active = props.active;
  }

  static create<K extends SourceKey>(props: CreateFeedProps<K>): Feed<K> {
    return new Feed({
      ...props,
      id: generateId(),
      active: true,
      version: 0,
    });
  }

  static restore<K extends SourceKey>(props: RestoreFeedProps<K>): Feed<K> {
    return new Feed(props);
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

  get active(): boolean {
    return this.#active;
  }
}
