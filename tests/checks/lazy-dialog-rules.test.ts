import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { eagerDialogMigration, lazyDialogProblems } from '#source/checks/lazy-dialog-rules';
import { repositoryRoot } from '#tests/repository-root';
import { writeTree } from '#tests/temporary-files';

const LAZY_FILE = 'source/client/features/lot/lazy-panel.tsx';
const EAGER_FILE = 'source/client/features/lot/eager-panel.tsx';

test('needs a lazy component as the only body of a routed dialog', () => {
  const root = writeTree({
    [EAGER_FILE]: [
      'export function Panel() {',
      '  return (',
      '    <FormDialog route="eager">',
      '      <TextField label="Name" />',
      '    </FormDialog>',
      '  );',
      '}',
    ].join('\n'),
    [LAZY_FILE]: [
      "const Body = lazy(async () => import('#source/client/features/lot/body'));",
      'export function Panel() {',
      '  return (',
      '    <>',
      '      <Sheet route="lazy">',
      '        <Body />',
      '      </Sheet>',
      '      <Dialog route="closing">{(close) => <Body onDone={close} />}</Dialog>',
      '      <Dialog title="No route">',
      '        <p>Text</p>',
      '      </Dialog>',
      '    </>',
      '  );',
      '}',
    ].join('\n'),
  });
  expect(lazyDialogProblems(root, [])).toStrictEqual([
    `${EAGER_FILE} renders the body of the routed dialog FormDialog eagerly; pass a lazy() component as its only child`,
  ]);
  expect(lazyDialogProblems(root, [EAGER_FILE])).toStrictEqual([]);
  expect(lazyDialogProblems(root, [EAGER_FILE, LAZY_FILE])).toStrictEqual([
    `${LAZY_FILE} has no eager routed dialog; take it off the lazy dialog migration list`,
  ]);
});

test('lists only files that exist in the repository', () => {
  expect(
    eagerDialogMigration.filter((path) => !existsSync(join(repositoryRoot(), path))),
  ).toStrictEqual([]);
});
