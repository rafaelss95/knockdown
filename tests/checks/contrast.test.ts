import type { Rule } from 'postcss';
import { parse } from 'postcss';
import { expect, test } from 'vitest';
import { clientStyleText } from '#source/checks/client-styles';
import { repositoryRoot } from '#tests/repository-root';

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
const OPAQUE_HEX_LENGTH = 7;
const ALPHA_DIGIT_POSITION = 7;
const colorTokenPattern = /^var\((--color-[a-z0-9-]+)\)$/u;
const textTokens = [
  '--color-danger',
  '--color-emphasis',
  '--color-highlight',
  '--color-muted',
  '--color-secondary',
  '--color-success',
  '--color-text',
  '--color-text-faint',
  '--color-text-soft',
  '--color-warning-text',
] as const;
const grounds = ['--color-background', '--color-surface'] as const;

function themeBlocks(): Map<string, Map<string, string>> {
  const style = clientStyleText(repositoryRoot());
  const start = style.indexOf(':root {');
  const body = style.slice(start, style.indexOf('}', start));
  const raw = new Map<string, readonly [string, string]>();
  for (const [, token = '', value = ''] of body.matchAll(/(--color-[a-z0-9-]+): ([^;]+);/gu)) {
    const [, lightValue, darkValue] = /^light-dark\((.+), (.+)\)$/u.exec(value) ?? [];
    raw.set(token, [lightValue ?? value, darkValue ?? value]);
  }
  const resolved = (theme: number, value: string): string | null => {
    const [, reference] = /^var\((--color-[a-z0-9-]+)\)$/u.exec(value) ?? [];
    if (reference == null) {
      return /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/u.test(value) ? value : null;
    }
    const referenced = raw.get(reference)?.[theme];
    return referenced == null ? null : resolved(theme, referenced);
  };
  const blocks = new Map<string, Map<string, string>>();
  for (const [theme, name] of ['light', 'dark'].entries()) {
    const tokens = new Map<string, string>();
    for (const [token, values] of raw) {
      const value = resolved(theme, values[theme] ?? '');
      if (value != null) {
        tokens.set(token, value);
      }
    }
    blocks.set(name, tokens);
  }
  return blocks;
}

function channelsOf(hex: string): number[] {
  return Array.from({ length: CHANNEL_COUNT }, (_, index) =>
    Number.parseInt(
      hex.slice(1 + index * CHANNEL_DIGIT_COUNT, 1 + (index + 1) * CHANNEL_DIGIT_COUNT),
      HEX_RADIX,
    ),
  );
}

function opaque(hex: string, ground: string): string {
  if (hex.length === OPAQUE_HEX_LENGTH) {
    return hex;
  }
  const alpha =
    Number.parseInt(
      hex.slice(ALPHA_DIGIT_POSITION, ALPHA_DIGIT_POSITION + CHANNEL_DIGIT_COUNT),
      HEX_RADIX,
    ) / CHANNEL_MAXIMUM;
  const groundChannels = channelsOf(ground);
  const mixed = channelsOf(hex).map((channel, index) =>
    Math.round(channel * alpha + (groundChannels[index] ?? 0) * (1 - alpha))
      .toString(HEX_RADIX)
      .padStart(CHANNEL_DIGIT_COUNT, '0'),
  );
  return `#${mixed.join('')}`;
}

function colorTokenOf(rule: Rule, properties: readonly string[]): string | null {
  let token: string | null = null;
  rule.each((node) => {
    if (node.type !== 'decl' || !properties.includes(node.prop)) {
      return;
    }
    const [, name] = colorTokenPattern.exec(node.value) ?? [];
    token = name ?? null;
  });
  return token;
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

test('keeps every text color, the focus ring, the chosen vote, and field borders readable in both themes', () => {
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
      check('--color-chosen', ground, GRAPHIC_CONTRAST);
      check('--color-control-border', ground, GRAPHIC_CONTRAST);
      check('--color-focus', ground, GRAPHIC_CONTRAST);
    }
    check('--color-on-button', '--color-button', TEXT_CONTRAST);
    check('--color-on-tooltip', '--color-tooltip', TEXT_CONTRAST);
    check('--color-on-brand', '--color-brand', TEXT_CONTRAST);
    check('--color-warning-text', '--color-warning-background', TEXT_CONTRAST);
    check('--color-danger', '--color-danger-background', TEXT_CONTRAST);
    check('--color-success', '--color-success-background', TEXT_CONTRAST);
    for (const toastGround of [
      '--color-danger-background',
      '--color-neutral-100',
      '--color-success-background',
    ]) {
      check('--color-text', toastGround, TEXT_CONTRAST);
      check('--color-text-soft', toastGround, TEXT_CONTRAST);
    }
  }
  expect(failures).toEqual([]);
});

test('keeps the text of every style rule readable on the background it sets, in both themes', () => {
  const failures: string[] = [];
  const themes = themeBlocks();
  parse(clientStyleText(repositoryRoot())).walkRules((rule) => {
    const color = colorTokenOf(rule, ['color']);
    const background = colorTokenOf(rule, ['background', 'background-color']);
    if (color == null || background == null) {
      return;
    }
    for (const [theme, tokens] of themes) {
      const foreground = tokens.get(color);
      const backdrop = tokens.get(background);
      const surface = tokens.get('--color-surface');
      if (foreground == null || backdrop == null || surface == null) {
        failures.push(`${theme} ${rule.selector} has no color for ${color} or ${background}`);
        continue;
      }
      const ground = opaque(backdrop, surface);
      const ratio = contrast(opaque(foreground, ground), ground);
      const minimum = /\.icon\b/u.test(rule.selector) ? GRAPHIC_CONTRAST : TEXT_CONTRAST;
      if (ratio < minimum) {
        failures.push(
          `${theme} ${rule.selector}: ${color} on ${background} ${ratio.toFixed(RATIO_DIGIT_COUNT)}`,
        );
      }
    }
  });
  expect(failures).toEqual([]);
});
