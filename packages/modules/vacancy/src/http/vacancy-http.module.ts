import { Module } from "@nestjs/common";
import { VacancyModule } from "../vacancy.module.js";
import { VacancyController } from "./vacancy.controller.js";

@Module({
  imports: [VacancyModule],
  controllers: [VacancyController],
})
export class VacancyHttpModule {}
