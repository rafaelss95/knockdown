import { expect, test } from 'vitest';
import { copyNumberProblems } from '#source/checks/copy-number-rules';

const COPY_FILE = '/project/source/client/texts/sentences.ts';

test('refuses a number written in the copy', () => {
  for (const text of [
    "const hint = 'Até 40 caracteres.';",
    `const note = \`Os arquivos ficam por 90 dias, \${name}.\`;`,
    "const date = 'Atualizado em 12/03.';",
  ]) {
    expect(copyNumberProblems(COPY_FILE, text)).toHaveLength(1);
  }
});

test('lets ordinals, legal references, examples, and codes through', () => {
  for (const text of [
    "const stage = 'Preço mínimo da 1ª praça';",
    "const law = 'art. 27, § 2º-A, da Lei 9.514 e CTN 130';",
    "const money = 'Apenas números. Ex.: 1.234,56';",
    "const paper = 'em papel A4';",
    `const limit = \`Até \${String(limit)} caracteres.\`;`,
    "import { copy } from '#source/client/copy2';",
  ]) {
    expect(copyNumberProblems(COPY_FILE, text)).toStrictEqual([]);
  }
  expect(
    copyNumberProblems('/project/source/client/format.ts', "const a = '40 dias';"),
  ).toStrictEqual([]);
});
