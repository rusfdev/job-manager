import { Module } from "@nestjs/common";
import { VacancyCoreModule } from "../core/index.js";
import { VacancyController } from "./vacancy-controller.js";

@Module({
  imports: [VacancyCoreModule],
  controllers: [VacancyController],
})
export class VacancyApiModule {}
