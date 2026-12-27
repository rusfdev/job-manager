import { Controller, UseFilters } from "@nestjs/common";
import { CurrentUser } from "@nestjs/authentication";
import { Implement } from "@orpc/nest";
import { implement, ORPCError } from "@orpc/server";
import { assertNever } from "@job-manager/lib/assert";
import { OrpcExceptionFilter } from "@job-manager/common";
import { type Actor, contract } from "@job-manager/contract";
import {
  CreateFeedHandler,
  DeleteFeedHandler,
  GetFeedHandler,
  GetFeedListHandler,
  RequestFeedCollectionHandler,
  UpdateFeedHandler,
} from "../core/index.js";

@Controller()
@UseFilters(OrpcExceptionFilter)
export class FeedController {
  constructor(
    private readonly createFeed: CreateFeedHandler,
    private readonly updateFeed: UpdateFeedHandler,
    private readonly deleteFeed: DeleteFeedHandler,
    private readonly requestFeedCollection: RequestFeedCollectionHandler,
    private readonly getFeed: GetFeedHandler,
    private readonly getFeedList: GetFeedListHandler,
  ) {}

  @Implement(contract.feed.list)
  list(@CurrentUser() actor: Actor) {
    return implement(contract.feed.list).handler(({ input }) =>
      this.getFeedList.execute({ ...input, ownerId: actor.id }),
    );
  }

  @Implement(contract.feed.get)
  get(@CurrentUser() actor: Actor) {
    return implement(contract.feed.get).handler(async ({ input }) => {
      const result = await this.getFeed.execute({ ownerId: actor.id, feedId: input.id });

      if (!result.isOk) {
        switch (result.error.code) {
          case "FEED_NOT_FOUND":
            throw new ORPCError("NOT_FOUND");
          default:
            assertNever(result.error.code);
        }
      }

      return result.value;
    });
  }

  @Implement(contract.feed.create)
  create(@CurrentUser() actor: Actor) {
    return implement(contract.feed.create).handler(async ({ input, errors }) => {
      const result = await this.createFeed.execute({
        ownerId: actor.id,
        sourceKey: input.source.key,
        settings: input.source.settings,
        interval: input.interval,
        active: input.active,
      });

      if (!result.isOk) {
        switch (result.error.code) {
          case "UNKNOWN_SOURCE":
            throw errors.UNKNOWN_SOURCE();
          case "INVALID_SOURCE_SETTINGS":
            throw errors.INVALID_SOURCE_SETTINGS();
          default:
            assertNever(result.error);
        }
      }

      return result.value;
    });
  }

  @Implement(contract.feed.update)
  update(@CurrentUser() actor: Actor) {
    return implement(contract.feed.update).handler(async ({ input, errors }) => {
      const { id: feedId, ...changes } = input;
      const result = await this.updateFeed.execute({ ...changes, ownerId: actor.id, feedId });

      if (!result.isOk) {
        switch (result.error.code) {
          case "FEED_NOT_FOUND":
            throw new ORPCError("NOT_FOUND");
          case "INVALID_SOURCE_SETTINGS":
            throw errors.INVALID_SOURCE_SETTINGS();
          default:
            assertNever(result.error);
        }
      }

      return result.value;
    });
  }

  @Implement(contract.feed.delete)
  delete(@CurrentUser() actor: Actor) {
    return implement(contract.feed.delete).handler(async ({ input }) => {
      const result = await this.deleteFeed.execute({ ownerId: actor.id, feedId: input.id });

      if (!result.isOk) {
        switch (result.error.code) {
          case "FEED_NOT_FOUND":
            throw new ORPCError("NOT_FOUND");
          default:
            assertNever(result.error.code);
        }
      }
    });
  }

  @Implement(contract.feed.collect)
  collect(@CurrentUser() actor: Actor) {
    return implement(contract.feed.collect).handler(async ({ input }) => {
      const result = await this.requestFeedCollection.execute({
        ownerId: actor.id,
        feedId: input.id,
      });

      if (!result.isOk) {
        switch (result.error.code) {
          case "FEED_NOT_FOUND":
            throw new ORPCError("NOT_FOUND");
          default:
            assertNever(result.error.code);
        }
      }
    });
  }
}
