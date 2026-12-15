import { Module } from "@nestjs/common";
import { FeedsModule } from "./feeds.module.js";
import { FeedController } from "./presentation/api/feed.controller.js";

@Module({
  imports: [FeedsModule],
  controllers: [FeedController],
})
export class FeedsApiModule {}
