import type { Decorator, Preview } from "@storybook/react-vite";
import { useLayoutEffect, type ReactNode } from "react";
import {
  COLOR_MODES,
  DEFAULT_THEME_PREFERENCES,
  THEMES,
  themeAttributes,
  type ThemePreferences,
} from "@job-manager/ui/theme";
import "./preview.css";

type ThemeRootProps = ThemePreferences & {
  enabled: boolean;
  children: ReactNode;
};

function ThemeRoot({ colorMode, theme, enabled, children }: ThemeRootProps) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const attributes = enabled ? Object.entries(themeAttributes({ colorMode, theme })) : [];
    for (const [name, value] of attributes) {
      root.setAttribute(name, value);
    }
    return () => {
      for (const [name] of attributes) {
        root.removeAttribute(name);
      }
    };
  }, [colorMode, theme, enabled]);
  return children;
}

const withTheme: Decorator = (Story, context) => {
  const { colorMode, theme } = context.globals as ThemePreferences;
  const isDocs = context.viewMode === "docs";
  const enabled = isDocs || context.parameters["themeAttributes"] !== false;
  return (
    <ThemeRoot colorMode={colorMode} theme={theme} enabled={enabled}>
      {isDocs ? (
        <div className="bg-background p-4 text-foreground">
          <Story />
        </div>
      ) : (
        <Story />
      )}
    </ThemeRoot>
  );
};

const preview: Preview = {
  globalTypes: {
    colorMode: {
      description: "Color mode",
      toolbar: { title: "Mode", items: [...COLOR_MODES], dynamicTitle: true },
    },
    theme: {
      description: "Theme",
      toolbar: {
        title: "Theme",
        items: THEMES.map(({ key, label }) => ({ value: key, title: label })),
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { ...DEFAULT_THEME_PREFERENCES },
  decorators: [withTheme],
  parameters: {
    a11y: { test: "error" },
  },
  tags: ["autodocs"],
};

export default preview;
