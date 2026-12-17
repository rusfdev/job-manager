import { Module } from "@nestjs/common";
import { FeedsCoreModule } from "../core/index.js";
import { FeedsController } from "./feeds.controller.js";

@Module({
  imports: [FeedsCoreModule],
  controllers: [FeedsController],
})
export class FeedsApiModule {}
