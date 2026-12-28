import type { ComponentProps } from "react";
import { themeAttributes, type ThemePreferences } from "./theme";

export type ThemeScopeProps = ComponentProps<"div"> & {
  preferences: ThemePreferences;
};

export function ThemeScope({ preferences, ...props }: ThemeScopeProps) {
  return <div {...props} {...themeAttributes(preferences)} />;
}
