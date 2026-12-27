import { Injectable } from "@nestjs/common";
import type { QueryHandler } from "@job-manager/common";
import { type SourceList, SOURCES, Source } from "@job-manager/contract";
import { SourceCollectorRegistry } from "../sources/source-collector-registry.js";

@Injectable()
export class GetSourceListHandler implements QueryHandler<void, SourceList> {
  constructor(private readonly sources: SourceCollectorRegistry) {}

  execute(): Promise<SourceList> {
    const list = SOURCES.filter(({ key }) => this.sources.get(key)).map(
      ({ key, name }): Source => ({
        key,
        name,
      }),
    );

    return Promise.resolve(list);
  }
}
