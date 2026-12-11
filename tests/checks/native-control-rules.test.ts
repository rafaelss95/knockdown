import { join } from 'node:path';
import { expect, test } from 'vitest';
import { nativeControlProblems } from '#source/checks/native-control-rules.ts';

const parts = join('/repo', 'source', 'client', 'design-system');
const screens = join('/repo', 'source', 'client', 'features', 'lots');

test('keeps native fields and buttons inside the component files', () => {
  expect(nativeControlProblems(join(parts, 'fields', 'text-input.tsx'), '<input />')).toEqual([]);
  expect(
    nativeControlProblems(join(parts, 'fields', 'search-box.tsx'), '<input /><button />'),
  ).toEqual([]);
  expect(nativeControlProblems(join(parts, 'select.tsx'), '<select></select>')).toEqual([]);
  expect(nativeControlProblems(join(parts, 'button.tsx'), '<button type="button" />')).toEqual([]);
  expect(nativeControlProblems(join(screens, 'lots.tsx'), '<Button>Salvar</Button>')).toEqual([]);
  expect(nativeControlProblems(join('/repo', 'tests', 'page.tsx'), '<input />')).toEqual([]);
  expect(nativeControlProblems(join(screens, 'lots.ts'), '<input />')).toEqual([]);
});

test('reports a native field or button outside the component files', () => {
  const screen = join(screens, 'lots.tsx');
  expect(
    nativeControlProblems(screen, '<input type="search" />\n<button type="submit" />'),
  ).toEqual([
    `${screen} uses a native input, select, or textarea instead of the field components`,
    `${screen} uses a native button instead of the button components`,
  ]);
  const field = join(parts, 'fields', 'text-field.tsx');
  expect(nativeControlProblems(field, '<button type="button" />')).toEqual([
    `${field} uses a native button instead of the button components`,
  ]);
  const panel = join(parts, 'debts-panel.tsx');
  expect(nativeControlProblems(panel, '<select name="kind">')).toEqual([
    `${panel} uses a native input, select, or textarea instead of the field components`,
  ]);
  expect(nativeControlProblems(panel, '<textarea />')).toHaveLength(1);
});
