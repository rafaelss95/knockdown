import { join } from 'node:path';
import { expect, test } from 'vitest';
import { submitButtonProblems } from '#source/checks/submit-button-rules';

const SCREEN = join('/repo', 'source', 'client', 'features', 'lots', 'new-lot-screen.tsx');

test('lets a submit button be busy while saving and a plain button be disabled', () => {
  expect(
    submitButtonProblems(SCREEN, '<Button isBusy={isSaving} isSubmit>Salvar</Button>'),
  ).toStrictEqual([]);
  expect(
    submitButtonProblems(
      SCREEN,
      '<Button disabledReason={reason} onClick={() => go()}>Ir</Button>',
    ),
  ).toStrictEqual([]);
  expect(
    submitButtonProblems(
      join('/repo', 'tests', 'page.tsx'),
      '<Button disabledReason={reason} isSubmit />',
    ),
  ).toStrictEqual([]);
  expect(submitButtonProblems(SCREEN.replace('.tsx', '.ts'), 'isSubmitDisabled')).toStrictEqual([]);
});

test('reports a submit button that cannot be pressed', () => {
  expect(
    submitButtonProblems(
      SCREEN,
      '<Button\n  disabledReason={isReady ? undefined : reason}\n  onClick={() => (isOpen ? close() : open())}\n  isSubmit\n>',
    ),
  ).toStrictEqual([
    `${SCREEN} disables a submit button: keep it pressable, show the problems, and use isBusy while saving`,
  ]);
  expect(submitButtonProblems(SCREEN, '<Button isSubmit disabledReason')).toStrictEqual([
    `${SCREEN} disables a submit button: keep it pressable, show the problems, and use isBusy while saving`,
  ]);
});

test('reports a way to disable the save button of a dialog', () => {
  expect(submitButtonProblems(SCREEN, '<FormDialog isSubmitDisabled={!isReady} />')).toStrictEqual([
    `${SCREEN} offers a way to disable a save button: keep it pressable and show the problems`,
  ]);
});
