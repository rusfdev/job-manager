import { Injectable } from "@nestjs/common";
import type { QueryHandler } from "@job-manager/common";
import { type Source, SOURCES } from "@job-manager/contract";
import { SourceCollectorRegistry } from "../sources/source-collector-registry.js";

@Injectable()
export class GetSourceListHandler implements QueryHandler<void, Source[]> {
  constructor(private readonly sources: SourceCollectorRegistry) {}

  execute(): Promise<Source[]> {
    const list = SOURCES.filter(({ key }) => this.sources.get(key)).map(
      ({ key, name }): Source => ({ key, name }),
    );

    return Promise.resolve(list);
  }
}
