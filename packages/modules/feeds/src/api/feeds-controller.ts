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
import {
  CreateFeedHandler,
  DeleteFeedHandler,
  RequestFeedCollectionHandler,
  UpdateFeedHandler,
} from "../core/index.js";

@Controller("feeds")
export class FeedsController {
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
    const id = unwrap(await this.createFeed.execute({ ...body, ownerId: actor.id }));
    return { id };
  }

  @Patch(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async update(
    @CurrentUser() actor: Actor,
    @Param("id", { schema: FeedId }) id: FeedId,
    @Body({ schema: UpdateFeedDto }) body: UpdateFeedDto,
  ): Promise<void> {
    unwrap(await this.updateFeed.execute({ ...body, ownerId: actor.id, feedId: id }));
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(
    @CurrentUser() actor: Actor,
    @Param("id", { schema: FeedId }) feedId: FeedId,
  ): Promise<void> {
    unwrap(await this.deleteFeed.execute({ ownerId: actor.id, feedId }));
  }

  @Post(":id/collect")
  @HttpCode(HttpStatus.ACCEPTED)
  async collect(
    @CurrentUser() actor: Actor,
    @Param("id", { schema: FeedId }) feedId: FeedId,
  ): Promise<void> {
    unwrap(await this.requestFeedCollection.execute({ ownerId: actor.id, feedId }));
  }
}
