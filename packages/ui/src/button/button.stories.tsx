import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { Button } from "@job-manager/ui/button";

const meta = {
  title: "Button",
  component: Button,
  args: { children: "Button" },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: { variant: "primary" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Button" })).toHaveAttribute("type", "button");
  },
};

export const Secondary: Story = { args: { variant: "secondary" } };

export const Ghost: Story = { args: { variant: "ghost" } };

export const Negative: Story = { args: { variant: "negative", children: "Delete" } };

export const Disabled: Story = { args: { disabled: true } };

export const Icon: Story = {
  args: {
    "size": "icon",
    "aria-label": "Add",
    "children": (
      <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor">
        <path d="M8 3v10M3 8h10" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
};

export const AsChild: Story = {
  args: {
    asChild: true,
    children: <a href="#as-child">Link</a>,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Link" })).not.toHaveAttribute("type");
  },
};
