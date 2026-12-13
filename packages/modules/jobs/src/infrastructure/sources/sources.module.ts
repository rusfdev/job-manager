import { Module, type OnModuleInit } from "@nestjs/common";
import { HttpClient, HttpClientModule } from "@nestjs/http-client";
import { SourceRegistry } from "../../application/source-registry.js";
import { DjinniSource } from "./rss/djinni/djinni-source.js";

@Module({
  imports: [HttpClientModule.register()],
  providers: [SourceRegistry],
  exports: [SourceRegistry],
})
export class SourcesModule implements OnModuleInit {
  constructor(
    private readonly registry: SourceRegistry,
    private readonly http: HttpClient,
  ) {}

  onModuleInit(): void {
    this.registry.register(new DjinniSource(this.http));
  }
}
