import { join } from 'node:path';
import { expect, test } from 'vitest';
import { typeScaleProblems } from '#source/checks/type-scale-rules.ts';

const stylesheet = join('/repo', 'source', 'client', 'main.css');

test('keeps every font size of the client on the type scale', () => {
  const css = [
    ':root { --font-size-body: 0.75rem; }',
    '.a { font-size: var(--font-size-body); }',
    '.b { font-size: inherit; }',
    '.c { font-size: 0.71875rem; }',
    '.d { color: red; font-size: 13px }',
  ].join('\n');
  expect(typeScaleProblems(stylesheet, css)).toEqual([
    `${stylesheet} sets font-size 0.71875rem outside the type scale`,
    `${stylesheet} sets font-size 13px outside the type scale`,
  ]);
  expect(typeScaleProblems(join('/repo', 'legacy', 'main.css'), '.c { font-size: 1px; }')).toEqual(
    [],
  );
  expect(
    typeScaleProblems(join('/repo', 'source', 'client', 'main.tsx'), 'font-size: 1px;'),
  ).toEqual([]);
});
