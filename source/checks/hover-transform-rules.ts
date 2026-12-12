import { isCssFile } from '#source/checks/file-kinds';

const rulePattern = /([^{}]+)\{([^{}]*)\}/gu;
const HOVER = ':hover';

export function hoverTransformProblems(filePath: string, text: string): readonly string[] {
  if (!isCssFile(filePath)) {
    return [];
  }
  const pointerless = new Set<string>();
  const moved = new Set<string>();
  for (const [, prelude = '', body = ''] of text
    .replaceAll(/\/\*[\s\S]*?\*\//gu, ' ')
    .matchAll(rulePattern)) {
    const selectors = prelude.split(',').map((part) => part.trim());
    if (/\bpointer-events:\s*none\b/u.test(body)) {
      for (const selector of selectors) {
        pointerless.add(selector);
      }
    }
    if (!/(?:^|;|\s)transform:/u.test(body)) {
      continue;
    }
    for (const selector of selectors) {
      const [, inside = ''] = /:hover\s+(.+)$/u.exec(selector) ?? [];
      const target = inside.split(/\s+|>|\+|~/u).at(-1) ?? '';
      if (!selector.includes(HOVER) || target.length === 0) {
        continue;
      }
      moved.add(target);
    }
  }
  const problems: string[] = [];
  for (const target of moved) {
    if (pointerless.has(target)) {
      continue;
    }
    problems.push(
      `${filePath} moves ${target} on hover without pointer-events: none, so it can cover the link of its row or card`,
    );
  }
  return problems;
}
