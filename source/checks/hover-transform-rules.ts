const rulePattern = /([^{}]+)\{([^{}]*)\}/gu;

export function hoverTransformProblems(style: string): ReadonlyArray<string> {
  const pointerless = new Set<string>();
  const moved = new Set<string>();
  for (const [, prelude = '', body = ''] of style
    .replaceAll(/\/\*[\s\S]*?\*\//gu, ' ')
    .matchAll(rulePattern)) {
    const selectors = prelude.split(',').map((part) => part.trim());
    addAll(pointerless, /\bpointer-events:\s*none\b/u.test(body) ? selectors : []);
    addAll(moved, /(?:^|;|\s)transform:/u.test(body) ? hoverTargets(selectors) : []);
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
    const [, inside = ''] = /:hover\s+(.+)$/u.exec(selector) ?? [];
    const target = inside.split(/\s+|>|\+|~/u).at(-1) ?? '';
    if (target.length === 0) {
      continue;
    }
    targets.push(target);
  }
  return targets;
}
