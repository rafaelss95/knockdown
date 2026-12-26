import { join } from 'node:path';
import { expect, test } from 'vitest';
import { quoteProblems } from '#source/checks/quote-rules';

const OPENING_QUOTE = '\u201C';
const CLOSING_QUOTE = '\u201D';
const APOSTROPHE = '\u2019';
const copyFile = join('/repo', 'source', 'client', 'copy.ts');
const curlyText = `Nenhum lote para ${OPENING_QUOTE}jardins${CLOSING_QUOTE}`;

test('lets source and tests use straight quotes and other files use any quote', () => {
  expect(quoteProblems(copyFile, 'Nenhum lote para "jardins" e o lote d\'água')).toStrictEqual([]);
  expect(quoteProblems(join('/repo', 'docs', 'decisions.md'), curlyText)).toStrictEqual([]);
});

test('reports a curly quote in source or test code', () => {
  expect(quoteProblems(copyFile, curlyText)).toStrictEqual([
    `${copyFile} uses a curly quote; write straight quotes " and '`,
  ]);
  const testFile = join('/repo', 'tests', 'client', 'lots.test.tsx');
  expect(quoteProblems(testFile, `lote d${APOSTROPHE}água`)).toStrictEqual([
    `${testFile} uses a curly quote; write straight quotes " and '`,
  ]);
});

test('asks for double quotes in CSS and ignores apostrophes in CSS comments', () => {
  const stylesheet = join('/repo', 'source', 'client', 'main.css');
  expect(
    quoteProblems(stylesheet, '/* the group\'s list */\n.surface[data-look="card"] {}'),
  ).toStrictEqual([]);
  expect(quoteProblems(stylesheet, ".box[data-look='strip'] {}")).toStrictEqual([
    `${stylesheet} uses single quotes; CSS strings take double quotes`,
  ]);
});
