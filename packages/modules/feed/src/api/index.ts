import { Module } from "@nestjs/common";
import { FeedCoreModule } from "../core/index.js";
import { FeedController } from "./feed-controller.js";
import { SourceController } from "./source-controller.js";

@Module({
  imports: [FeedCoreModule],
  controllers: [FeedController, SourceController],
})
export class FeedApiModule {}
