# @job-manager/ui

React UI kit based on shadcn, consumed from source, framework-agnostic.

## Structure

- `src/<purpose>/` — one folder and one `exports` subpath per purpose;
  `index.ts` exports the public API, including `<Name>Props`.
- `src/lib/` — internals, imported as `#lib/<file>`, not exported.
- Purposes import each other only by subpath: `@job-manager/ui/button`.

## Usage

```css
@import "tailwindcss";
@import "@job-manager/ui/styles.css";
```

The app stores `ThemePreferences` and spreads `themeAttributes(preferences)`
on `<html>` or uses `ThemeScope`. `--ui-font-sans` sets the font.

## Themes

- `src/theme/themes/<key>.css` — a token is `light-dark(<light>, <dark>)`
  or `var(--<token>)` when it repeats another one.
- New theme: add the CSS file, import it in `theme.css`, add `{ key, label }`
  to `THEMES`.
- New token: add it to every theme file, `@theme inline` in `theme.css` and
  `SWATCH_CLASSES` in `theme.stories.tsx`.
- Needs Chrome 123, Safari 17.5, Firefox 120.

## Rules

- No `dark:`: Tailwind's `dark:` follows the OS, not `data-color-mode`. Use a
  token; a test enforces it.
- `data-color-mode` always goes with `data-theme`; the production build needs
  both.

## Add a shadcn component

1. `pnpm dlx shadcn@latest add <component> --path src/<purpose>`.
2. Revert the `cn` dependency the CLI adds to `package.json` and
   `pnpm-lock.yaml`.
3. Import `cn` from `#lib/cn`, use named exports, keep only needed variants,
   replace `dark:` with tokens, keep `"use client"`.
4. Add `index.ts`, stories and the `exports` line.

## Storybook

- Stories run as tests in light and dark OS schemes; a11y violations fail.
- `styles.css` skips stories; `.storybook/preview.css` scans them.
