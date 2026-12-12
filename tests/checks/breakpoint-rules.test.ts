import { join } from 'node:path';
import { expect, test } from 'vitest';
import { breakpointProblems, deviceWordProblems } from '#source/checks/breakpoint-rules';

const root = join('/', 'repository');

test('names layouts after the screen width, never after a device', () => {
  const component = join(root, 'source', 'client', 'shell.tsx');
  expect(
    deviceWordProblems(component, 'const isPhone = useMobileView() || isDesktop || isPhone;\n'),
  ).toEqual([
    `${component} says phone; name layouts after the screen width, as in small screen, not after a device`,
    `${component} says mobile; name layouts after the screen width, as in small screen, not after a device`,
    `${component} says desktop; name layouts after the screen width, as in small screen, not after a device`,
  ]);
  const style = join(root, 'source', 'client', 'main.css');
  expect(deviceWordProblems(style, '.stack[data-tablet] {\n}\n')).toHaveLength(1);
  expect(deviceWordProblems(style, '.stack[data-small-screen] {\n}\n')).toEqual([]);
});

test('leaves the rules, their tests, and the documents alone', () => {
  expect(deviceWordProblems(join(root, 'source', 'checks', 'rule.ts'), 'phone')).toEqual([]);
  expect(deviceWordProblems(join(root, 'tests', 'checks', 'rule.test.ts'), 'phone')).toEqual([]);
  expect(deviceWordProblems(join(root, 'docs', 'decisions.md'), 'phone')).toEqual([]);
});

test('keeps every breakpoint in one sheet and every media query on its names', () => {
  const breakpoints = join(root, 'source', 'client', 'styles', 'breakpoints.css');
  const definitions = [
    '@custom-media --small-screen (max-width: 45rem);',
    '@custom-media --medium-screen (max-width: 79.9375rem);',
    '@custom-media --large-screen (min-width: 80rem);',
  ];
  expect(breakpointProblems(breakpoints, definitions.join('\n'))).toEqual([]);
  expect(breakpointProblems(breakpoints, definitions.slice(1).join('\n'))).toEqual([
    `${breakpoints} must define ${definitions[0] ?? ''}`,
  ]);
  const button = join(root, 'source', 'client', 'design-system', 'button.css');
  expect(
    breakpointProblems(
      button,
      '@custom-media --tiny (max-width: 1rem);\n@media (max-width: 45rem) {}',
    ),
  ).toEqual([
    `${button} defines a breakpoint; keep them all in ${join('source', 'client', 'styles', 'breakpoints.css')}`,
    `${button} must use @media (--small-screen) instead of @media (max-width: 45rem)`,
  ]);
  expect(breakpointProblems(join(root, 'source', 'client', 'app.tsx'), '@custom-media')).toEqual(
    [],
  );
});
