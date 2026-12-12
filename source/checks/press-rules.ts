import { isCssFile } from '#source/checks/file-kinds';

const rulePattern = /([^{}]+)\{([^{}]*)\}/gu;
const pseudoElementPattern = /::(?:after|before)$/u;
const ACTIVE = ':active';

export function pressProblems(filePath: string, text: string): readonly string[] {
  if (!isCssFile(filePath)) {
    return [];
  }
  const clickable: string[] = [];
  const pressed: string[] = [];
  for (const [, prelude = '', body = ''] of text
    .replace(/\/\*[\s\S]*?\*\//gu, ' ')
    .replaceAll(/^@[a-z-]+[^{;]*;$/gmu, '')
    .matchAll(rulePattern)) {
    for (const selector of prelude.split(',').map((part) => part.trim())) {
      if (selector.includes(ACTIVE)) {
        pressed.push(selector);
        continue;
      }
      if (/\bcursor:\s*pointer\b/u.test(body)) {
        clickable.push(selector.replace(pseudoElementPattern, ''));
      }
    }
  }
  const problems: string[] = [];
  for (const selector of new Set(clickable)) {
    if (pressed.some((active) => active.startsWith(`${selector}${ACTIVE}`))) {
      continue;
    }
    problems.push(`${filePath} makes ${selector} clickable with no ${ACTIVE} press`);
  }
  return problems;
}
