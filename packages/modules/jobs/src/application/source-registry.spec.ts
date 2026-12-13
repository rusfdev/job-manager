import { describe, expect, it } from "vitest";
import { ok } from "@job-manager/utils";
import { SourceKeySchema, SourceType } from "@job-manager/kernel";
import type { Source } from "./ports/source.port.js";
import { SourceRegistry } from "./source-registry.js";

const stub = (key: string): Source => ({
  key: SourceKeySchema.parse(key),
  type: SourceType.RSS,
  name: key,
  collect: () => Promise.resolve(ok([])),
});

describe("SourceRegistry", () => {
  it("returns a registered source", () => {
    const registry = new SourceRegistry();
    const djinni = stub("djinni");

    registry.register(djinni);

    expect(registry.get(djinni.key)).toBe(djinni);
  });

  it("returns nothing for an unknown key", () => {
    expect(new SourceRegistry().get(SourceKeySchema.parse("nope"))).toBeUndefined();
  });

  it("lists sources in registration order", () => {
    const registry = new SourceRegistry();
    const djinni = stub("djinni");
    const dou = stub("dou");

    registry.register(djinni);
    registry.register(dou);

    expect(registry.list()).toEqual([djinni, dou]);
  });

  it("refuses a second source with the same key", () => {
    const registry = new SourceRegistry();
    registry.register(stub("djinni"));

    expect(() => {
      registry.register(stub("djinni"));
    }).toThrow('Source "djinni" is already registered');
  });
});
