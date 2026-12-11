import { Body, Controller, Post } from "@nestjs/common";
import { CurrentUser } from "@nestjs/authentication";
import { unwrap } from "@job-manager/utils";
import type { Actor } from "@job-manager/kernel";
import {
  CreateFeedDtoSchema,
  type CreateFeedDto,
  type FeedCreatedDto,
} from "@job-manager/contracts";
import { CreateFeedCommand } from "../../application/commands/create-feed.command.js";

@Controller("feeds")
export class FeedController {
  constructor(private readonly createFeedCommand: CreateFeedCommand) {}

  @Post()
  async create(
    @CurrentUser() actor: Actor,
    @Body({ schema: CreateFeedDtoSchema }) body: CreateFeedDto,
  ): Promise<FeedCreatedDto> {
    const result = await this.createFeedCommand.execute({
      actor,
      sourceKey: body.sourceKey,
      keywords: body.keywords,
      excludeKeywords: body.excludeKeywords ?? [],
    });
    return { id: unwrap(result) };
  }
}
