import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { clientStyleText } from '#source/checks/client-styles';
import { isClientStylesheet } from '#source/checks/design-system-rules';
import { isTypeScriptSourceFile } from '#source/checks/file-kinds';
import { listFiles } from '#source/checks/files';

const RULE_PATTERN = /([^{}]+)\{([^{}]*)\}/gu;
const TOOLTIP_TOKEN_PATTERN = /var\(--color-(?:on-)?tooltip\)/u;
const TOOLTIP_SELECTOR_PATTERN = /^\.(?:media-card-chip|tooltip)\b/u;
const ACTION_BACKGROUND_PATTERN = /background:\s*var\(--color-button\)/u;
const CURRENT_TAB_SELECTOR = '.tab[aria-current="page"]';
const HEX_COLOR_PATTERN = /#[0-9a-fA-F]{3,8}\b/u;
const LITERAL_WHITE_BACKGROUND_PATTERN =
  /background(?:-color)?\s*:[^;]*\b(?:white|#fff\b|#ffffff\b)\b/iu;

export function colorTokenProblems(root: string): readonly string[] {
  const style = clientStyleText(root);
  return [
    ...(style.length === 0 ? [] : actionColorProblems(style)),
    ...paletteProblems(style),
    ...literalWhiteBackgroundProblems(root),
    ...sourceHexColorProblems(root),
  ];
}

export function actionColorProblems(style: string): readonly string[] {
  const problems: string[] = [];
  for (const match of style.matchAll(RULE_PATTERN)) {
    const [, selectorText = '', body = ''] = match;
    const selectors = selectorText.split(',').map((selector) => selector.trim());
    const isTooltipRule = selectors.every((selector) => TOOLTIP_SELECTOR_PATTERN.test(selector));
    if (TOOLTIP_TOKEN_PATTERN.test(body) && !isTooltipRule) {
      problems.push(
        `The style sheets give ${selectors.join(', ')} the tooltip color: actions and the current tab use --color-button`,
      );
    }
    const isCurrentTab = selectors.some((selector) => selector === CURRENT_TAB_SELECTOR);
    if (isCurrentTab && !ACTION_BACKGROUND_PATTERN.test(body)) {
      problems.push(`The style sheets must paint ${CURRENT_TAB_SELECTOR} with var(--color-button)`);
    }
  }
  return problems;
}

function literalWhiteBackgroundProblems(root: string): readonly string[] {
  const problems: string[] = [];
  for (const filePath of listFiles(root).filter((path) => isClientStylesheet(path))) {
    const style = readFileSync(filePath, 'utf8');
    for (const [index, line] of style.split('\n').entries()) {
      if (!LITERAL_WHITE_BACKGROUND_PATTERN.test(line) || /var\(--color-/u.test(line)) {
        continue;
      }
      problems.push(
        `${relative(root, filePath)}:${String(index + 1)} must not use a literal white background; use a var(--color-*) token`,
      );
    }
  }
  return problems;
}

function paletteProblems(style: string): readonly string[] {
  if (style.length === 0) {
    return [];
  }
  const problems: string[] = [];
  if (/--color-token-\d+/u.test(style)) {
    problems.push(
      'The style sheets must not keep legacy --color-token-* names after the palette rename',
    );
  }
  if (!style.includes('--color-neutral-100:') || !style.includes('--color-text:')) {
    problems.push('The style sheets must expose the semantic --color-* palette and role tokens');
  }
  if (!/--color-control-border:\s*var\(--color-/u.test(style)) {
    problems.push(
      'The style sheets must define --color-control-border with a semantic --color-* token',
    );
  }
  if (!style.includes('var(--color-control-border)')) {
    problems.push('The style sheets must style controls with var(--color-control-border)');
  }
  return problems;
}

function sourceHexColorProblems(root: string): readonly string[] {
  const problems: string[] = [];
  for (const filePath of listFiles(root)) {
    const relativePath = relative(root, filePath).replaceAll('\\', '/');
    if (!isHexCheckedSource(relativePath)) {
      continue;
    }
    const text = readFileSync(filePath, 'utf8');
    for (const [index, line] of text.split('\n').entries()) {
      if (!HEX_COLOR_PATTERN.test(line)) {
        continue;
      }
      problems.push(
        `${relativePath}:${String(index + 1)} must not use a hex color literal; define a CSS token and reference it with var()`,
      );
    }
  }
  return problems;
}

function isHexCheckedSource(relativePath: string): boolean {
  if (relativePath === 'source/checks/color-token-rules.ts') {
    return false;
  }
  return relativePath.startsWith('source/') && isTypeScriptSourceFile(relativePath);
}
