import { join } from 'node:path';
import { expect, test } from 'vitest';
import { markupProblems } from '#source/checks/markup-rules.ts';

const client = join('/repo', 'source', 'client');

test('keeps tables in DataView and links that look like buttons in ButtonLink', () => {
  const part = join(client, 'features', 'lots', 'lot-list.tsx');
  expect(markupProblems(part, 'export const view = <table />;')).toEqual([
    `${part} renders a table outside DataView`,
  ]);
  expect(
    markupProblems(join(client, 'design-system', 'data-view.tsx'), 'export const v = <table />;'),
  ).toEqual([]);
  expect(markupProblems(part, 'export const v = <a className="button" href="/x">x</a>;')).toEqual([
    `${part} styles a link as a button instead of using ButtonLink`,
  ]);
  expect(markupProblems(part, 'export const v = <a className="text-link" href="/x" />;')).toEqual(
    [],
  );
  expect(
    markupProblems(
      join(client, 'design-system', 'button.tsx'),
      'export const v = <a className="button" />;',
    ),
  ).toEqual([]);
});
