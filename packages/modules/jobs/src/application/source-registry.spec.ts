import { describe, expect, it } from "vitest";
import { ok } from "@job-manager/lib";
import type { SourceKey } from "@job-manager/contracts/jobs";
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
    const djinni = createSource("djinni");

    registry.register(djinni);

    expect(registry.get("djinni")).toBe(djinni);
  });

  it("returns nothing for a key without a registered source", () => {
    expect(new SourceRegistry().get("djinni")).toBeUndefined();
  });

  it("lists sources in registration order", () => {
    const registry = new SourceRegistry();
    const djinni = createSource("djinni");
    const telegram = createSource("telegram");

    registry.register(djinni);
    registry.register(telegram);

    expect(registry.list()).toEqual([djinni, telegram]);
  });

  it("refuses a second source with the same key", () => {
    const registry = new SourceRegistry();
    const register = () => registry.register(createSource("djinni"));
    register();

    expect(register).toThrow();
  });
});
