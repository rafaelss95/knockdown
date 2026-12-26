import { join } from 'node:path';
import { expect, test } from 'vitest';
import { nativeControlProblems } from '#source/checks/native-control-rules';

const PARTS = join('/repo', 'source', 'client', 'design-system');
const SCREENS = join('/repo', 'source', 'client', 'features', 'lots');

test('keeps native fields and buttons inside the component files', () => {
  expect(nativeControlProblems(join(PARTS, 'text-input.tsx'), '<input />')).toStrictEqual([]);
  expect(nativeControlProblems(join(PARTS, 'search-box.tsx'), '<input /><button />')).toStrictEqual(
    [],
  );
  expect(nativeControlProblems(join(PARTS, 'select-field.tsx'), '<select></select>')).toStrictEqual(
    [],
  );
  expect(
    nativeControlProblems(join(PARTS, 'button.tsx'), '<button type="button" />'),
  ).toStrictEqual([]);
  expect(nativeControlProblems(join(SCREENS, 'lots.tsx'), '<Button>Salvar</Button>')).toStrictEqual(
    [],
  );
  expect(nativeControlProblems(join('/repo', 'tests', 'page.tsx'), '<input />')).toStrictEqual([]);
  expect(nativeControlProblems(join(SCREENS, 'lots.ts'), '<input />')).toStrictEqual([]);
});

test('reports a native field or button outside the component files', () => {
  const screen = join(SCREENS, 'lots.tsx');
  expect(
    nativeControlProblems(screen, '<input type="search" />\n<button type="submit" />'),
  ).toStrictEqual([
    `${screen} uses a native input, select, or textarea instead of the field components`,
    `${screen} uses a native button instead of the button components`,
  ]);
  const field = join(PARTS, 'text-field.tsx');
  expect(nativeControlProblems(field, '<button type="button" />')).toStrictEqual([
    `${field} uses a native button instead of the button components`,
  ]);
  const panel = join(PARTS, 'debts-panel.tsx');
  expect(nativeControlProblems(panel, '<select name="kind">')).toStrictEqual([
    `${panel} uses a native input, select, or textarea instead of the field components`,
  ]);
  expect(nativeControlProblems(panel, '<textarea />')).toHaveLength(1);
});
