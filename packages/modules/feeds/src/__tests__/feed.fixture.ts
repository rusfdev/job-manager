import { generateId } from "@job-manager/lib";
import { Feed, type CreateFeedProps } from "../domain/feed.aggregate.js";
import { createDjinniSettings } from "./djinni-settings.fixture.js";
import { createTelegramSettings } from "./telegram-settings.fixture.js";

export type CreateDjinniFeedParams = Omit<Partial<CreateFeedProps<"djinni">>, "sourceKey">;

export function createDjinniFeed(props: CreateDjinniFeedParams = {}) {
  const { ownerId = generateId(), settings = createDjinniSettings() } = props;

  return Feed.create({
    ownerId,
    sourceKey: "djinni",
    settings,
    interval: props.interval,
    active: props.active,
  });
}

export type CreateTelegramFeedParams = Omit<Partial<CreateFeedProps<"telegram">>, "sourceKey">;

export function createTelegramFeed(props: CreateTelegramFeedParams = {}) {
  const { ownerId = generateId(), settings = createTelegramSettings() } = props;

  return Feed.create({
    ownerId,
    sourceKey: "telegram",
    settings,
    interval: props.interval,
    active: props.active,
  });
}
