import { join } from 'node:path';
import { expect, test } from 'vitest';
import { submitButtonProblems } from '#source/checks/submit-button-rules';

const screen = join('/repo', 'source', 'client', 'features', 'lots', 'new-lot-screen.tsx');

test('lets a submit button be busy while saving and a plain button be disabled', () => {
  expect(
    submitButtonProblems(screen, '<Button isBusy={isSaving} isSubmit>Salvar</Button>'),
  ).toEqual([]);
  expect(
    submitButtonProblems(
      screen,
      '<Button disabledReason={reason} onClick={() => go()}>Ir</Button>',
    ),
  ).toEqual([]);
  expect(
    submitButtonProblems(
      join('/repo', 'tests', 'page.tsx'),
      '<Button disabledReason={reason} isSubmit />',
    ),
  ).toEqual([]);
  expect(submitButtonProblems(screen.replace('.tsx', '.ts'), 'isSubmitDisabled')).toEqual([]);
});

test('reports a submit button that cannot be pressed', () => {
  expect(
    submitButtonProblems(
      screen,
      '<Button\n  disabledReason={isReady ? undefined : reason}\n  onClick={() => (isOpen ? close() : open())}\n  isSubmit\n>',
    ),
  ).toEqual([
    `${screen} disables a submit button: keep it pressable, show the problems, and use isBusy while saving`,
  ]);
  expect(submitButtonProblems(screen, '<Button isSubmit disabledReason')).toEqual([
    `${screen} disables a submit button: keep it pressable, show the problems, and use isBusy while saving`,
  ]);
});

test('reports a way to disable the save button of a dialog', () => {
  expect(submitButtonProblems(screen, '<FormDialog isSubmitDisabled={!isReady} />')).toEqual([
    `${screen} offers a way to disable a save button: keep it pressable and show the problems`,
  ]);
});
