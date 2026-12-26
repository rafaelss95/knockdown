import { join } from 'node:path';
import { expect, test } from 'vitest';
import { markupProblems } from '#source/checks/markup-rules';

const client = join('/repo', 'source', 'client');

test('keeps tables in DataView and links that look like buttons in ButtonLink', () => {
  const part = join(client, 'features', 'lots', 'lot-list.tsx');
  expect(markupProblems(part, 'export const view = <table />;')).toStrictEqual([
    `${part} renders a table outside DataView`,
  ]);
  expect(
    markupProblems(join(client, 'design-system', 'data-view.tsx'), 'export const v = <table />;'),
  ).toStrictEqual([]);
  expect(
    markupProblems(part, 'export const v = <a className="button" href="/x">x</a>;'),
  ).toStrictEqual([`${part} styles a link as a button instead of using ButtonLink`]);
  expect(
    markupProblems(part, 'export const v = <a className="text-link" href="/x" />;'),
  ).toStrictEqual([]);
  expect(
    markupProblems(
      join(client, 'design-system', 'button.tsx'),
      'export const v = <a className="button" />;',
    ),
  ).toStrictEqual([]);
});
