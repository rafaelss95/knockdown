import { join } from 'node:path';
import { expect, test } from 'vitest';
import {
  declarationValueProblems,
  elementSelectorProblems,
} from '#source/checks/selector-element-rules';

const root = join('/', 'repository', 'source', 'client');
const sheet = join(root, 'design-system', 'sample.css');
const base = join(root, 'styles', 'base.css');

test('keeps element selectors in the base sheet and classes everywhere else', () => {
  const css = [
    '.sheet td {\n  padding: 0;\n}',
    '.field input,\n.field-control {\n  color: red;\n}',
    '.list > li + li::before {\n  content: "";\n}',
    '.row:has(.link) :is(.button, .chip):not(.link) {\n  position: relative;\n}',
    '.search-input::-webkit-search-cancel-button {\n  display: none;\n}',
    '.surface:is([data-look="panel"], [data-look="framed"]) {\n  gap: 0;\n}',
    '@keyframes pop {\n  from {\n    opacity: 0;\n  }\n}',
    '@media (--small-screen) {\n  .tab {\n    gap: 0;\n  }\n}',
  ].join('\n\n');
  const reason = 'give the part a class, since element selectors live only in';
  expect(elementSelectorProblems(sheet, css)).toEqual([
    `${sheet} selects the element td in .sheet td; ${reason} ${join('source', 'client', 'styles', 'base.css')}`,
    `${sheet} selects the element input in .field input; ${reason} ${join('source', 'client', 'styles', 'base.css')}`,
    `${sheet} selects the element li in .list > li + li::before; ${reason} ${join('source', 'client', 'styles', 'base.css')}`,
  ]);
  expect(elementSelectorProblems(base, 'button,\ninput {\n  font: inherit;\n}')).toEqual([]);
  expect(elementSelectorProblems(join('/', 'repository', 'docs', 'page.css'), 'td {}')).toEqual([]);
});

test('refuses a colon inside a declaration value, which the browser drops', () => {
  const css = [
    '.chip {\n  transition: transform: var(--motion-press) ease;\n}',
    '.tab {\n  transition: transform var(--motion-press) ease;\n  background: url("data:image/png");\n}',
  ].join('\n\n');
  expect(declarationValueProblems(sheet, css)).toEqual([
    `${sheet} has a colon inside the value of transition: transform: var(--motion-press) ease; the browser drops it`,
  ]);
  expect(declarationValueProblems(join(root, 'app.tsx'), css)).toEqual([]);
});
