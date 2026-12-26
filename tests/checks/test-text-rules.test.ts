import { expect, test } from 'vitest';
import {
  copyVocabulary,
  testTextProblems,
  visibleTextProblems,
} from '#source/checks/test-text-rules';
import { writeTree } from '#tests/temporary-files';

const COPY_SOURCE = [
  'export const copy = {',
  "  action: { save: 'Salvar lote' },",
  "  common: { documents: 'Link do edital' },",
  "  'reason-required': 'Diga o motivo.',",
  '};',
].join('\n');
const TEST_PATH = 'tests/client/lots.test.tsx';

test('learns the words of the copy and leaves out its keys and the shared words', () => {
  const vocabulary = copyVocabulary([COPY_SOURCE]);
  expect([...vocabulary].toSorted()).toStrictEqual(['diga', 'edital', 'lote', 'motivo', 'salvar']);
});

test('flags a query, an assertion, a pattern, or a title that names the copy', () => {
  const vocabulary = copyVocabulary([COPY_SOURCE]);
  const problems = visibleTextProblems(
    TEST_PATH,
    [
      "test('clicks Salvar', () => {",
      "  screen.getByRole('button', { name: 'Salvar lote' });",
      "  expect(panel).toHaveTextContent('Diga o motivo.');",
      '  screen.getByText(/^Link do edital/u);',
      "  expect(panel).toHaveTextContent('Ação');",
      '});',
    ].join('\n'),
    vocabulary,
  );
  expect(problems).toStrictEqual([
    'tests/client/lots.test.tsx:1 names the visible text "clicks Salvar" in place of the copy; take it from the copy or name the test data in a constant',
    'tests/client/lots.test.tsx:2 names the visible text "Salvar lote" in place of the copy; take it from the copy or name the test data in a constant',
    'tests/client/lots.test.tsx:3 names the visible text "Diga o motivo." in place of the copy; take it from the copy or name the test data in a constant',
    'tests/client/lots.test.tsx:4 names the visible text "^Link do edital" in place of the copy; take it from the copy or name the test data in a constant',
    'tests/client/lots.test.tsx:5 names the visible text "Ação" in place of the copy; take it from the copy or name the test data in a constant',
  ]);
});

test('lets test data, links, module paths, keys, and shared words through', () => {
  const vocabulary = copyVocabulary([COPY_SOURCE]);
  const problems = visibleTextProblems(
    TEST_PATH,
    [
      "import { copy } from '#source/client/lote';",
      "const REASON = 'Diga o motivo.';",
      "test('saves the link of the lot', async () => {",
      "  await import('#source/client/lote/salvar');",
      "  fireEvent.input(field, { target: { value: 'Salvar lote' } });",
      "  typeInto(field, 'Diga o motivo.');",
      "  await client.post('/api/lots', { note: 'Ação do lote' });",
      "  expect(link).toHaveAttribute('href', 'https://example.test/lote');",
      "  screen.getByRole('link', { name: REASON });",
      "  const answers = { 'reason-required': REASON };",
      '});',
    ].join('\n'),
    vocabulary,
  );
  expect(problems).toStrictEqual([]);
});

test('reads the copy and the client tests of the repository', () => {
  const root = writeTree({
    'source/client/copy.ts': COPY_SOURCE,
    'source/client/texts/labels.ts': "export const label = (): string => 'Venda direta';",
    'tests/checks/lots.test.ts': "screen.getByText('Venda direta');",
    'tests/client/lots.test.tsx': "screen.getByText('Venda direta');",
  });
  expect(testTextProblems(root)).toStrictEqual([
    'tests/client/lots.test.tsx:1 names the visible text "Venda direta" in place of the copy; take it from the copy or name the test data in a constant',
  ]);
});
