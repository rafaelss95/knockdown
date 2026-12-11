import { expect, test } from 'vitest';
import { lazyDialogProblems, missingLazyDialogFiles } from '#source/checks/lazy-dialog-rules';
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
  expect(lazyDialogProblems(root, [])).toEqual([
    `${EAGER_FILE} renders the body of the routed dialog FormDialog eagerly; pass a lazy() component as its only child`,
  ]);
  expect(lazyDialogProblems(root, [EAGER_FILE])).toEqual([]);
  expect(lazyDialogProblems(root, [EAGER_FILE, LAZY_FILE])).toEqual([
    `${LAZY_FILE} has no eager routed dialog; take it off the lazy dialog migration list`,
  ]);
  expect(missingLazyDialogFiles(root, [EAGER_FILE, 'source/client/features/gone.tsx'])).toEqual([
    'source/client/features/gone.tsx does not exist; take it off the lazy dialog migration list',
  ]);
});

test('lists only files that exist in the repository', () => {
  expect(missingLazyDialogFiles(process.cwd())).toEqual([]);
});
