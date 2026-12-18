import { describe, expect, it } from "vitest";
import { createSource } from "../__tests__/create-source.js";
import { SourceRegistry } from "./source-registry.js";

describe("SourceRegistry", () => {
  it("returns a registered source", () => {
    const registry = new SourceRegistry([]);
    const djinni = createSource("djinni");
    registry.register(djinni);
    const source = registry.get("djinni");

    expect(source).toBe(djinni);
  });

  it("registers the sources it is created with", () => {
    const djinni = createSource("djinni");
    const registry = new SourceRegistry([djinni]);

    expect(registry.get("djinni")).toBe(djinni);
  });

  it("returns nothing for a key without a registered source", () => {
    const registry = new SourceRegistry([]);
    const source = registry.get("djinni");

    expect(source).toBeUndefined();
  });

  it("lists sources in registration order", () => {
    const registry = new SourceRegistry([]);
    const sources = [createSource("djinni"), createSource("telegram")];

    for (const source of sources) {
      registry.register(source);
    }

    expect(registry.list()).toEqual(sources);
  });

  it("refuses a second source with the same key", () => {
    const registry = new SourceRegistry([]);
    const register = () => registry.register(createSource("djinni"));
    register();

    expect(register).toThrow();
  });
});
