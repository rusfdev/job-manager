import { Controller, UseFilters } from "@nestjs/common";
import { Implement } from "@orpc/nest";
import { implement } from "@orpc/server";
import { OrpcExceptionFilter } from "@job-manager/common";
import { contract } from "@job-manager/contract";
import { GetSourceListHandler } from "../core/index.js";

@Controller()
@UseFilters(OrpcExceptionFilter)
export class SourceController {
  constructor(private readonly getSourceList: GetSourceListHandler) {}

  @Implement(contract.source.list)
  list() {
    return implement(contract.source.list).handler(() => this.getSourceList.execute());
  }
}
