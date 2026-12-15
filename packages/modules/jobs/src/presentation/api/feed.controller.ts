import { Body, Controller, Post } from "@nestjs/common";
import { CurrentUser } from "@nestjs/authentication";
import { unwrap } from "@job-manager/lib";
import type { Actor } from "@job-manager/contracts";
import { CreateFeedDto, type FeedCreatedDto } from "@job-manager/contracts/jobs";
import { CreateFeedCommand } from "../../application/commands/create-feed.command.js";

@Controller("feeds")
export class FeedController {
  constructor(private readonly createFeedCommand: CreateFeedCommand) {}

  @Post()
  async create(
    @CurrentUser() actor: Actor,
    @Body({ schema: CreateFeedDto }) body: CreateFeedDto,
  ): Promise<FeedCreatedDto> {
    const result = await this.createFeedCommand.execute({ actor, ...body });
    return { id: unwrap(result) };
  }
}
