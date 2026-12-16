import { describe, expect, it } from "vitest";
import { createSource } from "../__tests__/source.fixture.js";
import { SourceRegistry } from "./source-registry.js";

describe("SourceRegistry", () => {
  it("returns a registered source", () => {
    const registry = new SourceRegistry();
    const djinni = createSource("djinni");

    registry.register(djinni);
    const source = registry.get("djinni");

    expect(source).toBe(djinni);
  });

  it("returns nothing for a key without a registered source", () => {
    const registry = new SourceRegistry();

    const source = registry.get("djinni");

    expect(source).toBeUndefined();
  });

  it("lists sources in registration order", () => {
    const registry = new SourceRegistry();
    const djinni = createSource("djinni");
    const telegram = createSource("telegram");

    registry.register(djinni);
    registry.register(telegram);
    const sources = registry.list();

    expect(sources).toEqual([djinni, telegram]);
  });

  it("refuses a second source with the same key", () => {
    const registry = new SourceRegistry();
    const register = () => registry.register(createSource("djinni"));
    register();

    expect(register).toThrow();
  });
});
