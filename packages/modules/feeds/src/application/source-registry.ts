import type { SourceKey } from "@job-manager/contracts/feeds";
import type { Source } from "./ports/source.port.js";

export class SourceRegistry {
  readonly #sources = new Map<SourceKey, Source>();

  register(source: Source): void {
    if (this.#sources.has(source.key)) {
      throw new Error(`Source "${source.key}" is already registered`);
    }
    this.#sources.set(source.key, source);
  }

  get<K extends SourceKey>(key: K): Source<K> | undefined {
    return this.#sources.get(key) as Source<K> | undefined;
  }

  list(): Source[] {
    return [...this.#sources.values()];
  }
}
