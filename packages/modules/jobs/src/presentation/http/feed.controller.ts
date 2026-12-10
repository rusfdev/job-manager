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
import { unwrap } from "@job-manager/common";
import { type Principal, FeedId } from "@job-manager/kernel";
import {
  CreateFeedDto,
  UpdateFeedDto,
  type FeedCreatedDto,
  type FeedDto,
  type JobsImportedDto,
} from "@job-manager/contracts";
import { ActivateFeedCommand } from "../../application/commands/activate-feed.command.js";
import { CreateFeedCommand } from "../../application/commands/create-feed.command.js";
import { DeactivateFeedCommand } from "../../application/commands/deactivate-feed.command.js";
import { DeleteFeedCommand } from "../../application/commands/delete-feed.command.js";
import { ImportJobsCommand } from "../../application/commands/import-jobs.command.js";
import { UpdateFeedCommand } from "../../application/commands/update-feed.command.js";
import { GetFeedListQuery } from "../../application/queries/get-feed-list.query.js";

@Controller("feeds")
export class FeedController {
  constructor(
    private readonly createFeedCommand: CreateFeedCommand,
    private readonly updateFeedCommand: UpdateFeedCommand,
    private readonly deleteFeedCommand: DeleteFeedCommand,
    private readonly activateFeedCommand: ActivateFeedCommand,
    private readonly deactivateFeedCommand: DeactivateFeedCommand,
    private readonly importJobsCommand: ImportJobsCommand,
    private readonly getFeedListQuery: GetFeedListQuery,
  ) {}

  @Get()
  list(@CurrentUser() principal: Principal): Promise<FeedDto[]> {
    return this.getFeedListQuery.execute({ ownerId: principal.id });
  }

  @Post()
  async create(
    @CurrentUser() principal: Principal,
    @Body({ schema: CreateFeedDto }) body: CreateFeedDto,
  ): Promise<FeedCreatedDto> {
    const result = await this.createFeedCommand.execute({
      ownerId: principal.id,
      sourceKey: body.sourceKey,
      keywords: body.keywords,
      excludeKeywords: body.excludeKeywords ?? [],
    });
    return { id: unwrap(result) };
  }

  @Patch(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async update(
    @CurrentUser() principal: Principal,
    @Param("id", { schema: FeedId }) id: FeedId,
    @Body({ schema: UpdateFeedDto }) { keywords, excludeKeywords }: UpdateFeedDto,
  ): Promise<void> {
    const result = await this.updateFeedCommand.execute({
      ownerId: principal.id,
      feedId: id,
      keywords,
      excludeKeywords: excludeKeywords ?? [],
    });
    unwrap(result);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(
    @CurrentUser() principal: Principal,
    @Param("id", { schema: FeedId }) id: FeedId,
  ): Promise<void> {
    unwrap(await this.deleteFeedCommand.execute({ ownerId: principal.id, feedId: id }));
  }

  @Post(":id/activate")
  @HttpCode(HttpStatus.NO_CONTENT)
  async activate(
    @CurrentUser() principal: Principal,
    @Param("id", { schema: FeedId }) id: FeedId,
  ): Promise<void> {
    unwrap(await this.activateFeedCommand.execute({ ownerId: principal.id, feedId: id }));
  }

  @Post(":id/deactivate")
  @HttpCode(HttpStatus.NO_CONTENT)
  async deactivate(
    @CurrentUser() principal: Principal,
    @Param("id", { schema: FeedId }) id: FeedId,
  ): Promise<void> {
    unwrap(await this.deactivateFeedCommand.execute({ ownerId: principal.id, feedId: id }));
  }

  @Post(":id/import")
  @HttpCode(HttpStatus.OK)
  async import(
    @CurrentUser() principal: Principal,
    @Param("id", { schema: FeedId }) id: FeedId,
  ): Promise<JobsImportedDto> {
    return unwrap(await this.importJobsCommand.execute({ ownerId: principal.id, feedId: id }));
  }
}
