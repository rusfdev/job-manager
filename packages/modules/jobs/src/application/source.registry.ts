import { Injectable } from "@nestjs/common";
import type { SourceKey } from "@job-manager/contracts";
import type { Source } from "./ports/source.port.js";

@Injectable()
export class SourceRegistry {
  readonly #sources = new Map<SourceKey, Source>();

  register(source: Source): void {
    if (this.#sources.has(source.key)) {
      throw new Error(`Source "${source.key}" is already registered`);
    }
    this.#sources.set(source.key, source);
  }

  get(key: SourceKey): Source | undefined {
    return this.#sources.get(key);
  }

  list(): Source[] {
    return [...this.#sources.values()];
  }
}
