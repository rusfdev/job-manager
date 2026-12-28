export const COLOR_MODES = ["auto", "light", "dark"] as const;

export type ColorMode = (typeof COLOR_MODES)[number];

export interface ThemeDefinition {
  key: string;
  label: string;
}

export const THEMES = [
  { key: "default", label: "Default" },
] as const satisfies readonly ThemeDefinition[];

export type ThemeKey = (typeof THEMES)[number]["key"];

export interface ThemePreferences {
  colorMode: ColorMode;
  theme: ThemeKey;
}

export const DEFAULT_THEME_PREFERENCES: Readonly<ThemePreferences> = Object.freeze({
  colorMode: "auto",
  theme: "default",
});

export function themeAttributes(preferences: ThemePreferences) {
  return {
    "data-color-mode": preferences.colorMode,
    "data-theme": preferences.theme,
  };
}

export type ThemeAttributes = ReturnType<typeof themeAttributes>;
