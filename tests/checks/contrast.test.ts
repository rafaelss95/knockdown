import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { repositoryRoot } from "#tests/repository-root.ts";

const TEXT_CONTRAST = 4.5;
const GRAPHIC_CONTRAST = 3;
const LINEAR_THRESHOLD = 0.0393;
const LINEAR_DIVISOR = 12.92;
const GAMMA_ADDEND = 0.055;
const GAMMA_DIVISOR = 1.055;
const GAMMA = 2.4;
const RED_WEIGHT = 0.2126;
const GREEN_WEIGHT = 0.7152;
const BLUE_WEIGHT = 0.0722;
const LUMINANCE_FLARE = 0.05;
const CHANNEL_MAXIMUM = 255;
const HEX_RADIX = 16;
const CHANNEL_DIGIT_COUNT = 2;
const CHANNEL_COUNT = 3;
const RATIO_DIGIT_COUNT = 2;
const textTokens = [
  "--color-brand",
  "--color-hypothesis",
  "--color-loss",
  "--color-profit",
  "--color-text",
  "--color-text-muted",
  "--color-warning",
] as const;
const grounds = ["--color-background", "--color-surface"] as const;

function themeBlocks(): Map<string, Map<string, string>> {
  const style = readFileSync(join(repositoryRoot(), "source", "client", "main.css"), "utf8");
  const blocks = new Map<string, Map<string, string>>();
  for (const [name, selector] of [
    ["dark", ':root[data-theme="dark"] {'],
    ["light", ":root {"],
  ] as const) {
    const start = style.indexOf(selector);
    const body = style.slice(start, style.indexOf("}", start));
    const tokens = new Map<string, string>();
    for (const [, token, value] of body.matchAll(/(--color-[a-z-]+): (#[0-9a-f]{6});/gu)) {
      tokens.set(token ?? "", value ?? "");
    }
    blocks.set(name, tokens);
  }
  return blocks;
}

function luminance(hex: string): number {
  const offsets = Array.from(
    { length: CHANNEL_COUNT },
    (_, index) => 1 + index * CHANNEL_DIGIT_COUNT,
  );
  const [red = 0, green = 0, blue = 0] = offsets.map((offset) => {
    const digits = hex.slice(offset, offset + CHANNEL_DIGIT_COUNT);
    const channel = Number.parseInt(digits, HEX_RADIX) / CHANNEL_MAXIMUM;
    return channel <= LINEAR_THRESHOLD
      ? channel / LINEAR_DIVISOR
      : ((channel + GAMMA_ADDEND) / GAMMA_DIVISOR) ** GAMMA;
  });
  return RED_WEIGHT * red + GREEN_WEIGHT * green + BLUE_WEIGHT * blue;
}

function contrast(foreground: string, background: string): number {
  const [darker, lighter] = [luminance(foreground), luminance(background)].toSorted(
    (one, other) => one - other,
  );
  return ((lighter ?? 0) + LUMINANCE_FLARE) / ((darker ?? 0) + LUMINANCE_FLARE);
}

test("keeps every text color, the focus ring, the chosen vote, and field borders readable in both themes", () => {
  const failures: string[] = [];
  for (const [theme, tokens] of themeBlocks()) {
    const check = (foreground: string, background: string, minimum: number): void => {
      const foregroundColor = tokens.get(foreground);
      const backgroundColor = tokens.get(background);
      if (foregroundColor == null || backgroundColor == null) {
        failures.push(`${theme} has no color for ${foreground} or ${background}`);
        return;
      }
      const ratio = contrast(foregroundColor, backgroundColor);
      if (ratio < minimum) {
        failures.push(
          `${theme} ${foreground} on ${background}: ${ratio.toFixed(RATIO_DIGIT_COUNT)}`,
        );
      }
    };
    for (const ground of grounds) {
      for (const token of textTokens) {
        check(token, ground, TEXT_CONTRAST);
      }
      check("--color-chosen", ground, GRAPHIC_CONTRAST);
      check("--color-line-strong", ground, GRAPHIC_CONTRAST);
      check("--color-focus", ground, GRAPHIC_CONTRAST);
    }
    check("--color-on-brand", "--color-brand", TEXT_CONTRAST);
    check("--color-cost", "--color-surface", GRAPHIC_CONTRAST);
  }
  expect(failures).toEqual([]);
});
