import { Module } from "@nestjs/common";
import { FeedsModule } from "./module.js";
import { FeedsController } from "./presentation/controllers/feeds-controller.js";

@Module({
  imports: [FeedsModule],
  controllers: [FeedsController],
})
export class FeedsApiModule {}
