import { readFileSync } from 'node:fs';
import { clientStyleText } from '#source/checks/client-styles';
import { isTypeScriptSourceFile } from '#source/checks/file-kinds';
import { listFiles, relativePathOf } from '#source/checks/files';

const ALIASED_BORDER_PATTERN = /--color-control-border:\s*var\(--color-/u;
const RULE_PATTERN = /([^{}]+)\{([^{}]*)\}/gu;
const TOOLTIP_TOKEN_PATTERN = /var\(--color-(?:on-)?tooltip\)/u;
const TOOLTIP_SELECTOR_PATTERN = /^\.(?:media-card-chip|tooltip)\b/u;
const ACTION_BACKGROUND_PATTERN = /background:\s*var\(--color-button\)/u;
const CURRENT_TAB_SELECTOR = '.tab[aria-current="page"]';
const HEX_COLOR_PATTERN = /#[0-9a-fA-F]{3,8}\b/u;

export function colorTokenProblems(root: string): ReadonlyArray<string> {
  const style = clientStyleText(root);
  return [actionColorProblems(style), paletteProblems(style), sourceHexColorProblems(root)].flat();
}

export function actionColorProblems(style: string): ReadonlyArray<string> {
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

function paletteProblems(style: string): ReadonlyArray<string> {
  if (style.length === 0) {
    return [];
  }
  const problems: string[] = [];
  if (!style.includes('--color-neutral-100:') || !style.includes('--color-text:')) {
    problems.push('The style sheets must expose the semantic --color-* palette and role tokens');
  }
  if (!ALIASED_BORDER_PATTERN.test(style)) {
    problems.push(
      'The style sheets must define --color-control-border with a semantic --color-* token',
    );
  }
  if (!style.includes('var(--color-control-border)')) {
    problems.push('The style sheets must style controls with var(--color-control-border)');
  }
  return problems;
}

function sourceHexColorProblems(root: string): ReadonlyArray<string> {
  const problems: string[] = [];
  for (const filePath of listFiles(root)) {
    const relativePath = relativePathOf(root, filePath);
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
  return relativePath.startsWith('source/') && isTypeScriptSourceFile(relativePath);
}
