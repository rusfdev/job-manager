import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from "@nestjs/common";
import { CurrentUser } from "@nestjs/authentication";
import { unwrap } from "@job-manager/lib";
import type { Actor } from "@job-manager/contracts";
import { CreateFeedDto, type FeedDto, FeedId, UpdateFeedDto } from "@job-manager/contracts/feeds";
import {
  CreateFeedHandler,
  DeleteFeedHandler,
  GetFeedHandler,
  GetFeedListHandler,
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
    private readonly getFeed: GetFeedHandler,
    private readonly getFeedList: GetFeedListHandler,
  ) {}

  @Get()
  list(@CurrentUser() actor: Actor): Promise<FeedDto[]> {
    return this.getFeedList.execute({ ownerId: actor.id });
  }

  @Get(":id")
  async get(
    @CurrentUser() actor: Actor,
    @Param("id", { schema: FeedId }) feedId: FeedId,
  ): Promise<FeedDto> {
    return unwrap(await this.getFeed.execute({ ownerId: actor.id, feedId }));
  }

  @Post()
  async create(
    @CurrentUser() actor: Actor,
    @Body({ schema: CreateFeedDto }) body: CreateFeedDto,
  ): Promise<FeedDto> {
    const feedId = unwrap(await this.createFeed.execute({ ...body, ownerId: actor.id }));
    return unwrap(await this.getFeed.execute({ ownerId: actor.id, feedId }));
  }

  @Patch(":id")
  async update(
    @CurrentUser() actor: Actor,
    @Param("id", { schema: FeedId }) feedId: FeedId,
    @Body({ schema: UpdateFeedDto }) body: UpdateFeedDto,
  ): Promise<FeedDto> {
    unwrap(await this.updateFeed.execute({ ...body, ownerId: actor.id, feedId }));
    return unwrap(await this.getFeed.execute({ ownerId: actor.id, feedId }));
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
