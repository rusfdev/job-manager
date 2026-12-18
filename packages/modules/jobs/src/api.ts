import { Module } from "@nestjs/common";
import { JobsModule } from "./module.js";
import { JobsController } from "./presentation/controllers/jobs-controller.js";

@Module({
  imports: [JobsModule],
  controllers: [JobsController],
})
export class JobsApiModule {}
