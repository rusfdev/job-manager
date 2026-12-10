import { Module } from "@nestjs/common";
import { JobsModule } from "./jobs.module.js";
import { FeedController } from "./presentation/http/feed.controller.js";
import { JobController } from "./presentation/http/job.controller.js";

@Module({
  imports: [JobsModule],
  controllers: [JobController, FeedController],
})
export class JobsHttpModule {}
