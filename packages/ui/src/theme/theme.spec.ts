import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { THEMES } from "./theme";

const SRC = join(import.meta.dirname, "..");
const DARK_VARIANT = /\bdark(?=:)/u;
const COLOR_TOKEN = /--color-[\w-]+: var\(--([\w-]+)\)/gu;

it("has no dark variant classes in the package source", () => {
  const files = globSync("**/*.{ts,tsx,css}", { cwd: SRC });
  const withDark = files.filter((file) => DARK_VARIANT.test(readFileSync(join(SRC, file), "utf8")));
  expect(withDark).toEqual([]);
});

it.each(THEMES)("defines every color token in the $key theme", ({ key }) => {
  const themeCss = readFileSync(join(SRC, "theme/theme.css"), "utf8");
  const css = readFileSync(join(SRC, `theme/themes/${key}.css`), "utf8");
  const tokens = [...themeCss.matchAll(COLOR_TOKEN)].map(([, token]) => token);
  expect(tokens).not.toEqual([]);
  expect(tokens.filter((token) => !css.includes(`--${token}:`))).toEqual([]);
});
