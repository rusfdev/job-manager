import { Module, type OnModuleInit } from "@nestjs/common";
import { HttpClient, HttpClientModule } from "@nestjs/http-client";
import { SourceRegistry } from "../../application/source-registry.js";
import { DjinniSource } from "./djinni/djinni-source.js";
import { RssConnector } from "./rss/rss-connector.js";

@Module({
  imports: [HttpClientModule.register()],
  providers: [
    {
      provide: SourceRegistry,
      useFactory: () => new SourceRegistry(),
    },
  ],
  exports: [SourceRegistry],
})
export class SourcesModule implements OnModuleInit {
  constructor(
    private readonly registry: SourceRegistry,
    private readonly http: HttpClient,
  ) {}

  onModuleInit(): void {
    const rss = new RssConnector(this.http);

    this.registry.register(new DjinniSource(rss));
  }
}
