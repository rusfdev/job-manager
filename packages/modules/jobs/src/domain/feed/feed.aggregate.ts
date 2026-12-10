import { generateId } from "@job-manager/utils";
import {
  type FeedId,
  type SourceKey,
  type UserId,
  AggregateRoot,
  type AggregateRootProps,
} from "@job-manager/kernel";
import type { FeedSettings } from "./feed-settings.js";

interface FeedProps extends AggregateRootProps<FeedId> {
  ownerId: UserId;
  sourceKey: SourceKey;
  settings: FeedSettings;
  active: boolean;
}

export type CreateFeedProps = Pick<FeedProps, "ownerId" | "sourceKey" | "settings">;

export type RestoreFeedProps = FeedProps;

export class Feed extends AggregateRoot<FeedId> {
  readonly #ownerId: UserId;
  readonly #sourceKey: SourceKey;
  #settings: FeedSettings;
  #active: boolean;

  private constructor(props: FeedProps) {
    super(props);
    this.#ownerId = props.ownerId;
    this.#sourceKey = props.sourceKey;
    this.#settings = props.settings;
    this.#active = props.active;
  }

  static create(props: CreateFeedProps): Feed {
    return new Feed({
      ...props,
      id: generateId(),
      active: true,
      version: 0,
    });
  }

  static restore(props: RestoreFeedProps): Feed {
    return new Feed(props);
  }

  get ownerId(): UserId {
    return this.#ownerId;
  }

  get sourceKey(): SourceKey {
    return this.#sourceKey;
  }

  get settings(): FeedSettings {
    return this.#settings;
  }

  get active(): boolean {
    return this.#active;
  }

  isOwnedBy(userId: UserId): boolean {
    return this.#ownerId === userId;
  }

  changeSettings(settings: FeedSettings): void {
    this.#settings = settings;
  }

  activate(): void {
    this.#active = true;
  }

  deactivate(): void {
    this.#active = false;
  }
}
