import { join } from 'node:path';
import { expect, test } from 'vitest';
import { deviceWordProblems } from '#source/checks/breakpoint-rules';

const root = join('/', 'repository');

test('names layouts after the screen width, never after a device', () => {
  const component = join(root, 'source', 'client', 'shell.tsx');
  expect(
    deviceWordProblems(component, 'const isPhone = useMobileView() || isDesktop || isPhone;\n'),
  ).toStrictEqual([
    `${component} says phone; name layouts after the screen width, as in small screen, not after a device`,
    `${component} says mobile; name layouts after the screen width, as in small screen, not after a device`,
    `${component} says desktop; name layouts after the screen width, as in small screen, not after a device`,
  ]);
  const style = join(root, 'source', 'client', 'main.css');
  expect(deviceWordProblems(style, '.stack[data-tablet] {\n}\n')).toHaveLength(1);
  expect(deviceWordProblems(style, '.stack[data-small-screen] {\n}\n')).toStrictEqual([]);
});

test('leaves the rules, their tests, and the documents alone', () => {
  expect(deviceWordProblems(join(root, 'source', 'checks', 'rule.ts'), 'phone')).toStrictEqual([]);
  expect(deviceWordProblems(join(root, 'tests', 'checks', 'rule.test.ts'), 'phone')).toStrictEqual(
    [],
  );
  expect(deviceWordProblems(join(root, 'docs', 'decisions.md'), 'phone')).toStrictEqual([]);
});
