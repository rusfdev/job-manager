import { Module } from "@nestjs/common";
import { JobsModule } from "./jobs.module.js";
import { JobController } from "./presentation/http/job.controller.js";

@Module({
  imports: [JobsModule],
  controllers: [JobController],
})
export class JobsHttpModule {}
