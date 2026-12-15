import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Patch, Post } from "@nestjs/common";
import { CurrentUser } from "@nestjs/authentication";
import { unwrap } from "@job-manager/lib";
import type { Actor } from "@job-manager/contracts";
import {
  CreateFeedDto,
  type FeedCreatedDto,
  FeedId,
  UpdateFeedDto,
} from "@job-manager/contracts/feeds";
import { CreateFeedHandler } from "../../application/commands/create-feed.js";
import { DeleteFeedHandler } from "../../application/commands/delete-feed.js";
import { RequestFeedCollectionHandler } from "../../application/commands/request-feed-collection.js";
import { UpdateFeedHandler } from "../../application/commands/update-feed.js";

@Controller("feeds")
export class FeedController {
  constructor(
    private readonly createFeed: CreateFeedHandler,
    private readonly updateFeed: UpdateFeedHandler,
    private readonly deleteFeed: DeleteFeedHandler,
    private readonly requestFeedCollection: RequestFeedCollectionHandler,
  ) {}

  @Post()
  async create(
    @CurrentUser() actor: Actor,
    @Body({ schema: CreateFeedDto }) body: CreateFeedDto,
  ): Promise<FeedCreatedDto> {
    const result = await this.createFeed.execute({ actor, ...body });
    return { id: unwrap(result) };
  }

  @Patch(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async update(
    @CurrentUser() actor: Actor,
    @Param("id", { schema: FeedId }) id: FeedId,
    @Body({ schema: UpdateFeedDto }) body: UpdateFeedDto,
  ): Promise<void> {
    const result = await this.updateFeed.execute({ actor, feedId: id, ...body });
    unwrap(result);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(
    @CurrentUser() actor: Actor,
    @Param("id", { schema: FeedId }) id: FeedId,
  ): Promise<void> {
    const result = await this.deleteFeed.execute({ actor, feedId: id });
    unwrap(result);
  }

  @Post(":id/collect")
  @HttpCode(HttpStatus.ACCEPTED)
  async collect(
    @CurrentUser() actor: Actor,
    @Param("id", { schema: FeedId }) id: FeedId,
  ): Promise<void> {
    const result = await this.requestFeedCollection.execute({ actor, feedId: id });
    unwrap(result);
  }
}
