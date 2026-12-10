import { expect, test } from 'vitest';
import { timingNamingProblems } from '#source/checks/timing-naming-rules.ts';

const filePath = 'sample.ts';
const TIMEOUT_IN_MILLISECONDS = 100;

test('allows const time names that end with _IN_MILLISECONDS', () => {
  const source = [`const MENU_OPEN_DELAY_IN_MILLISECONDS = ${TIMEOUT_IN_MILLISECONDS};`, ''].join(
    '\n',
  );
  expect(timingNamingProblems(filePath, source)).toEqual([]);
});

test('ignores non-script files', () => {
  const source = 'const MENU_OPEN_DELAY = 1;\n';
  expect(timingNamingProblems('sample.astro', source)).toEqual([]);
});
