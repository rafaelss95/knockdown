import { join } from 'node:path';
import { expect, test } from 'vitest';
import { markupProblems } from '#source/checks/markup-rules.ts';

const client = join('/repo', 'source', 'client');

test('keeps native tags out of the screens', () => {
  const screen = join(client, 'features', 'lots', 'lots-screen.tsx');
  expect(markupProblems(screen, 'export const view = <Panel title="x"><Text /></Panel>;')).toEqual(
    [],
  );
  expect(markupProblems(screen, 'export const view = <div><p>x</p></div>;')).toEqual([
    `${screen} renders a native <div> instead of a design system component`,
    `${screen} renders a native <p> instead of a design system component`,
  ]);
  expect(markupProblems(screen, 'export const view = <motion.li />;')).toEqual([
    `${screen} renders a native <motion.li> instead of a design system component`,
  ]);
  const part = join(client, 'design-system', 'panel.tsx');
  expect(markupProblems(part, 'export const view = <section><h2>x</h2></section>;')).toEqual([]);
  expect(markupProblems(join(client, 'features', 'lots', 'lots.ts'), '<div />')).toEqual([]);
});

test('keeps tables in DataTable and links that look like buttons in ButtonLink', () => {
  const part = join(client, 'features', 'lots', 'lot-list.tsx');
  expect(markupProblems(part, 'export const view = <table />;')).toEqual([
    `${part} renders a table outside DataTable`,
  ]);
  expect(
    markupProblems(join(client, 'design-system', 'data-table.tsx'), 'export const v = <table />;'),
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
