import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import {
  COLOR_MODES,
  DEFAULT_THEME_PREFERENCES,
  THEMES,
  ThemeScope,
  type ColorMode,
  type ThemeKey,
} from "@job-manager/ui/theme";

const SWATCH_CLASSES = {
  "background": "bg-background",
  "foreground": "bg-foreground",
  "card": "bg-card",
  "card-foreground": "bg-card-foreground",
  "popover": "bg-popover",
  "popover-foreground": "bg-popover-foreground",
  "primary": "bg-primary",
  "primary-foreground": "bg-primary-foreground",
  "secondary": "bg-secondary",
  "secondary-foreground": "bg-secondary-foreground",
  "muted": "bg-muted",
  "muted-foreground": "bg-muted-foreground",
  "accent": "bg-accent",
  "accent-foreground": "bg-accent-foreground",
  "negative": "bg-negative",
  "border": "bg-border",
  "input": "bg-input",
  "ring": "bg-ring",
} as const;

const TOKENS = Object.keys(SWATCH_CLASSES) as (keyof typeof SWATCH_CLASSES)[];

const PREVIEW_MODES = ["light", "dark"] as const;

function ThemePreview({
  themeKey,
  label,
  colorMode,
}: {
  themeKey: ThemeKey;
  label: string;
  colorMode: ColorMode;
}) {
  return (
    <ThemeScope
      preferences={{ colorMode, theme: themeKey }}
      className="flex flex-col gap-3 rounded-lg border bg-background p-4 text-foreground"
    >
      <h2 className="text-base font-semibold">
        {label} · {colorMode}
      </h2>
      <p>Text on background</p>
      <p className="rounded-md bg-primary px-2 py-1 text-primary-foreground">Text on primary</p>
      <ul className="grid grid-cols-2 gap-2 text-sm">
        {TOKENS.map((token) => (
          <li key={token} className="flex items-center gap-2">
            <span className={`size-5 shrink-0 rounded border ${SWATCH_CLASSES[token]}`} />
            {token}
          </li>
        ))}
      </ul>
    </ThemeScope>
  );
}

function backgroundOf(root: HTMLElement, selector: string): string {
  const element = root.querySelector(selector);
  return element === null ? "" : getComputedStyle(element).backgroundColor;
}

const meta = {
  title: "Theme/ThemeScope",
  component: ThemeScope,
} satisfies Meta<typeof ThemeScope>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllThemes: Story = {
  args: { preferences: DEFAULT_THEME_PREFERENCES },
  render: () => (
    <div className="grid gap-4 md:grid-cols-2">
      {THEMES.flatMap((theme) =>
        PREVIEW_MODES.map((colorMode) => (
          <ThemePreview
            key={`${theme.key}-${colorMode}`}
            themeKey={theme.key}
            label={theme.label}
            colorMode={colorMode}
          />
        )),
      )}
    </div>
  ),
};

export const Modes: Story = {
  args: { preferences: DEFAULT_THEME_PREFERENCES },
  render: () => (
    <div className="grid gap-4 md:grid-cols-3">
      {COLOR_MODES.map((colorMode) => (
        <ThemeScope
          key={colorMode}
          preferences={{ ...DEFAULT_THEME_PREFERENCES, colorMode }}
          data-mode-preview={colorMode}
          className="rounded-lg border bg-background p-4 text-foreground"
        >
          {colorMode}
        </ThemeScope>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const background = (colorMode: string): string =>
      backgroundOf(canvasElement, `[data-mode-preview="${colorMode}"]`);
    const prefersDark = matchMedia("(prefers-color-scheme: dark)").matches;
    await expect(background("light")).not.toBe(background("dark"));
    await expect(background("auto")).toBe(background(prefersDark ? "dark" : "light"));
  },
};

export const Nested: Story = {
  args: { preferences: DEFAULT_THEME_PREFERENCES },
  render: () => (
    <div className="grid gap-4 md:grid-cols-2">
      {PREVIEW_MODES.map((outer) => {
        const inner = outer === "light" ? "dark" : "light";
        return (
          <ThemeScope
            key={outer}
            preferences={{ ...DEFAULT_THEME_PREFERENCES, colorMode: outer }}
            data-nested-outer={outer}
            className="rounded-lg border bg-background p-4 text-foreground"
          >
            {outer}
            <ThemeScope
              preferences={{ ...DEFAULT_THEME_PREFERENCES, colorMode: inner }}
              data-nested-inner={inner}
              className="mt-2 rounded-md border bg-background p-4 text-foreground"
            >
              {inner} inside {outer}
            </ThemeScope>
          </ThemeScope>
        );
      })}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const background = (role: string, colorMode: string): string =>
      backgroundOf(canvasElement, `[data-nested-${role}="${colorMode}"]`);
    await expect(PREVIEW_MODES.map((colorMode) => background("inner", colorMode))).toEqual(
      PREVIEW_MODES.map((colorMode) => background("outer", colorMode)),
    );
    await expect(backgroundOf(canvasElement, '[data-nested-outer="light"]')).not.toBe(
      backgroundOf(canvasElement, '[data-nested-outer="dark"]'),
    );
  },
};

export const Defaults: Story = {
  args: { preferences: DEFAULT_THEME_PREFERENCES },
  parameters: { themeAttributes: false },
  render: () => (
    <div className="grid gap-4 md:grid-cols-2">
      <div data-defaults="unscoped" className="rounded-lg border bg-background p-4 text-foreground">
        No attributes
      </div>
      <ThemeScope
        preferences={DEFAULT_THEME_PREFERENCES}
        data-defaults="scoped"
        className="rounded-lg border bg-background p-4 text-foreground"
      >
        Default preferences
      </ThemeScope>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const background = (kind: string): string =>
      backgroundOf(canvasElement, `[data-defaults="${kind}"]`);
    await expect(document.documentElement).not.toHaveAttribute("data-color-mode");
    await expect(background("unscoped")).not.toBe("");
    await expect(background("unscoped")).toBe(background("scoped"));
  },
};
