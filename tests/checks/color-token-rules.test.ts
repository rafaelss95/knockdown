import type { AtRule, Rule } from 'postcss';
import { parse } from 'postcss';
import { expect, test } from 'vitest';
import { clientStyleText } from '#source/checks/client-styles';
import { actionColorProblems, colorTokenProblems } from '#source/checks/color-token-rules';
import { repositoryRoot } from '#tests/repository-root';
import { writeTree } from '#tests/temporary-files';

test('checks source hex colors outside stylesheets', () => {
  const root = writeTree({
    'public/styles/ignored.css': '.sample { color: #123456; }\n',
    'source/sample.ts': 'const accent = "#123456";\n',
    'source/screen.tsx': 'export const mark = <svg fill="#123456" />;\n',
  });
  expect(colorTokenProblems(root)).toStrictEqual([
    'source/sample.ts:1 must not use a hex color literal; define a CSS token and reference it with var()',
    'source/screen.tsx:1 must not use a hex color literal; define a CSS token and reference it with var()',
  ]);
});

test('reports missing palette contract and missing main stylesheet', () => {
  const root = writeTree({
    'source/client/main.css': "@import '#source/client/styles/tokens.css';\n",
    'source/client/styles/tokens.css': '.sample { color: red; }\n',
  });
  expect(colorTokenProblems(root)).toStrictEqual([
    'The style sheets must expose the semantic --color-* palette and role tokens',
    'The style sheets must define --color-control-border with a semantic --color-* token',
    'The style sheets must style controls with var(--color-control-border)',
  ]);
  expect(colorTokenProblems(writeTree({}))).toStrictEqual([]);
});

test('keeps the tooltip color off actions and paints the current tab with the action color', () => {
  expect(
    actionColorProblems(
      ".tooltip { background-color: var(--color-tooltip); }\n.media-card-chip { color: var(--color-on-tooltip); }\n.tab[aria-current='page'] { @media (width < 40rem) { background-color: var(--color-button); } }",
    ),
  ).toStrictEqual([]);
  expect(
    actionColorProblems(
      ".button[data-tone='primary'], .tooltip { background-color: var(--color-tooltip); }\n.tab[aria-current='page'] { @media (width < 40rem) { background-color: var(--color-tooltip); } }",
    ),
  ).toStrictEqual([
    "The style sheets give .button[data-tone='primary'], .tooltip the tooltip color: actions and the current tab use --color-button",
    "The style sheets give .tab[aria-current='page'] the tooltip color: actions and the current tab use --color-button",
    "The style sheets must paint .tab[aria-current='page'] with var(--color-button)",
  ]);
});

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
const RATIO_DIGIT_COUNT = 2;
const OPAQUE_HEX_LENGTH = 7;
const ALPHA_DIGIT_POSITION = 7;
const ICON_SELECTOR_PATTERN = /\.icon\b/u;
const COLOR_DECLARATION_PATTERN = /(--color-[a-z0-9-]+): ([^;]+);/gu;
const COLOR_TOKEN_PATTERN = /^var\((--color-[a-z0-9-]+)\)$/u;
const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/u;
const SHORT_HEX_COLOR_PATTERN = /^#(?<red>[0-9a-f])(?<green>[0-9a-f])(?<blue>[0-9a-f])$/u;
const LIGHT_DARK_PATTERN = /^light-dark\((.+), (.+)\)$/u;
const textTokens = [
  '--color-danger',
  '--color-emphasis',
  '--color-highlight',
  '--color-muted',
  '--color-success',
  '--color-text',
  '--color-text-faint',
  '--color-text-soft',
  '--color-warning-text',
] as const;
const grounds = ['--color-background', '--color-card', '--color-surface'] as const;

function themeBlocks(): Map<string, Map<string, string>> {
  const raw = themeValues();
  const blocks = new Map<string, Map<string, string>>();
  for (const [theme, name] of ['light', 'dark'].entries()) {
    const tokens = new Map<string, string>();
    for (const [token, values] of raw) {
      const value = resolvedColor(raw, theme, values[theme] ?? '');
      if (value != null) {
        tokens.set(token, value);
      }
    }
    blocks.set(name, tokens);
  }
  return blocks;
}

function themeValues(): ThemeValues {
  const style = clientStyleText(repositoryRoot());
  const start = style.indexOf(':root {');
  const body = style.slice(start, style.indexOf('}', start));
  const raw = new Map<string, readonly [string, string]>();
  for (const [, token = '', value = ''] of body.matchAll(COLOR_DECLARATION_PATTERN)) {
    const [, lightValue = value, darkValue = value] = LIGHT_DARK_PATTERN.exec(value) ?? [];
    raw.set(token, [longHex(lightValue), longHex(darkValue)]);
  }
  return raw;
}

function longHex(value: string): string {
  return value.replace(SHORT_HEX_COLOR_PATTERN, '#$<red>$<red>$<green>$<green>$<blue>$<blue>');
}

function resolvedColor(raw: ThemeValues, theme: number, value: string): string | null {
  const [, reference] = COLOR_TOKEN_PATTERN.exec(value) ?? [];
  if (reference == null) {
    return HEX_COLOR_PATTERN.test(value) ? value : null;
  }
  const referenced = raw.get(reference)?.[theme];
  return referenced == null ? null : resolvedColor(raw, theme, referenced);
}

function channelsOf(hex: string): ReadonlyArray<number> {
  return Array.from({ length: 3 }, (_item, index) =>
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

function colorTokenOf(block: AtRule | Rule, property: string): string | null {
  let token: string | null = null;
  block.each((node) => {
    if (node.type !== 'decl' || node.prop !== property) {
      return;
    }
    const [, name] = COLOR_TOKEN_PATTERN.exec(node.value) ?? [];
    token = name ?? null;
  });
  return token;
}

function luminance(hex: string): number {
  const [red = 0, green = 0, blue = 0] = channelsOf(hex).map((value) => {
    const channel = value / CHANNEL_MAXIMUM;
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

test('keeps every text color, the focus ring, and field borders readable in both themes', () => {
  const failures: string[] = [];
  for (const [theme, tokens] of themeBlocks()) {
    const check = (foreground: string, background: string, minimum: number): void => {
      failures.push(...tokenProblems({ background, foreground, minimum, theme, tokens }));
    };
    for (const ground of grounds) {
      for (const token of textTokens) {
        check(token, ground, TEXT_CONTRAST);
      }
      check('--color-control-border', ground, GRAPHIC_CONTRAST);
      check('--color-focus', ground, GRAPHIC_CONTRAST);
    }
    check('--color-amber', '--color-surface', GRAPHIC_CONTRAST);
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
  expect(failures).toStrictEqual([]);
});

test('keeps the text of every style rule readable on the background it sets, in both themes', () => {
  const failures: string[] = [];
  const themes = themeBlocks();
  parse(clientStyleText(repositoryRoot())).walkRules((rule) => {
    failures.push(...ruleProblems(rule, themes));
  });
  expect(failures).toStrictEqual([]);
});

function tokenProblems(pair: TokenPair): ReadonlyArray<string> {
  const { background, foreground, minimum, theme, tokens } = pair;
  const foregroundColor = tokens.get(foreground);
  const backgroundColor = tokens.get(background);
  if (foregroundColor == null || backgroundColor == null) {
    return [`${theme} has no color for ${foreground} or ${background}`];
  }
  const ratio = contrast(foregroundColor, backgroundColor);
  return ratio < minimum
    ? [`${theme} ${foreground} on ${background}: ${ratio.toFixed(RATIO_DIGIT_COUNT)}`]
    : [];
}

function ruleProblems(rule: Rule, themes: ReturnType<typeof themeBlocks>): ReadonlyArray<string> {
  const blocks: (AtRule | Rule)[] = [rule];
  rule.walkAtRules((atRule) => {
    blocks.push(atRule);
  });
  return blocks.flatMap((block) => {
    const color = colorTokenOf(block, 'color') ?? colorTokenOf(rule, 'color');
    const background =
      colorTokenOf(block, 'background-color') ?? colorTokenOf(rule, 'background-color');
    return color == null || background == null
      ? []
      : pairProblems({ background, color, selector: rule.selector, themes });
  });
}

function pairProblems(pair: RulePair): ReadonlyArray<string> {
  const { background, color, selector, themes } = pair;
  return [...themes].flatMap(([theme, tokens]) => {
    const foreground = tokens.get(color);
    const backdrop = tokens.get(background);
    const surface = tokens.get('--color-surface');
    if (foreground == null || backdrop == null || surface == null) {
      return [`${theme} ${selector} has no color for ${color} or ${background}`];
    }
    const ground = opaque(backdrop, surface);
    const ratio = contrast(opaque(foreground, ground), ground);
    const minimum = ICON_SELECTOR_PATTERN.test(selector) ? GRAPHIC_CONTRAST : TEXT_CONTRAST;
    return ratio < minimum
      ? [`${theme} ${selector}: ${color} on ${background} ${ratio.toFixed(RATIO_DIGIT_COUNT)}`]
      : [];
  });
}

type RulePair = {
  background: string;
  color: string;
  selector: string;
  themes: ReturnType<typeof themeBlocks>;
};

type ThemeValues = ReadonlyMap<string, readonly [string, string]>;

type TokenPair = {
  background: string;
  foreground: string;
  minimum: number;
  theme: string;
  tokens: ReadonlyMap<string, string>;
};
