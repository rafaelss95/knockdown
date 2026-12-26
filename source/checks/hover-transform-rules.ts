const COMMENT_PATTERN = /\/\*[\s\S]*?\*\//gu;
const UNTOUCHABLE_PATTERN = /\bpointer-events:\s*none\b/u;
const TRANSFORM_PATTERN = /(?:^|;|\s)transform:/u;
const HOVERED_CHILD_PATTERN = /:hover\s+(.+)$/u;
const COMBINATOR_PATTERN = /\s+|>|\+|~/u;
const RULE_PATTERN = /([^{}]+)\{([^{}]*)\}/gu;

export function hoverTransformProblems(style: string): ReadonlyArray<string> {
  const pointerless = new Set<string>();
  const moved = new Set<string>();
  for (const [, prelude = '', body = ''] of style
    .replaceAll(COMMENT_PATTERN, ' ')
    .matchAll(RULE_PATTERN)) {
    const selectors = prelude.split(',').map((part) => part.trim());
    addAll(pointerless, UNTOUCHABLE_PATTERN.test(body) ? selectors : []);
    addAll(moved, TRANSFORM_PATTERN.test(body) ? hoverTargets(selectors) : []);
  }
  const problems: string[] = [];
  for (const target of moved) {
    if (pointerless.has(target)) {
      continue;
    }
    problems.push(
      `The style sheets move ${target} on hover without pointer-events: none, so it can cover the link of its row or card`,
    );
  }
  return problems;
}

function addAll(names: Set<string>, added: ReadonlyArray<string>): void {
  for (const name of added) {
    names.add(name);
  }
}

function hoverTargets(selectors: ReadonlyArray<string>): ReadonlyArray<string> {
  const targets: string[] = [];
  for (const selector of selectors) {
    const [, inside = ''] = HOVERED_CHILD_PATTERN.exec(selector) ?? [];
    const target = inside.split(COMBINATOR_PATTERN).at(-1) ?? '';
    if (target.length === 0) {
      continue;
    }
    targets.push(target);
  }
  return targets;
}
