import { Module } from "@nestjs/common";
import { JobsModule } from "./jobs.module.js";
import { FeedController } from "./presentation/api/feed.controller.js";
import { JobController } from "./presentation/api/job.controller.js";

@Module({
  imports: [JobsModule],
  controllers: [JobController, FeedController],
})
export class JobsApiModule {}
