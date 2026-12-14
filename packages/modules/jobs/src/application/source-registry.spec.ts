import { describe, expect, it } from "vitest";
import { ok } from "@job-manager/utils";
import { SourceKey } from "@job-manager/kernel";
import type { Source } from "./ports/source.port.js";
import { SourceRegistry } from "./source-registry.js";

function createSource<K extends SourceKey>(key: K): Source<K> {
  return {
    key,
    name: key,
    collect: () => Promise.resolve(ok({ posts: [], rejected: [] })),
  };
}

describe("SourceRegistry", () => {
  it("returns a registered source", () => {
    const registry = new SourceRegistry();
    const djinni = createSource(SourceKey.DJINNI);

    registry.register(djinni);

    expect(registry.get(SourceKey.DJINNI)).toBe(djinni);
  });

  it("returns nothing for a key without a registered source", () => {
    expect(new SourceRegistry().get(SourceKey.DJINNI)).toBeUndefined();
  });

  it("lists sources in registration order", () => {
    const registry = new SourceRegistry();
    const djinni = createSource(SourceKey.DJINNI);
    const telegram = createSource(SourceKey.TELEGRAM);

    registry.register(djinni);
    registry.register(telegram);

    expect(registry.list()).toEqual([djinni, telegram]);
  });

  it("refuses a second source with the same key", () => {
    const registry = new SourceRegistry();
    const register = () => registry.register(createSource(SourceKey.DJINNI));
    register();

    expect(register).toThrow();
  });
});
