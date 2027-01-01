import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { problemText } from '#source/client/copy';
import { Form, FormLook } from '#source/client/design-system/form';
import { ProblemList } from '#source/client/design-system/problem-list';
import { ToastProvider } from '#source/client/design-system/toast';
import { shownToast } from '#tests/client/controls';
import { hasPart, partsIn } from '#tests/client/parts';

const PROBLEM = 'selection';

test('lists the problems of a form inside it', () => {
  render(
    <ToastProvider>
      <Form look={FormLook.PAGE} onSubmit={() => null}>
        <ProblemList problems={[PROBLEM]} />
      </Form>
    </ToastProvider>,
  );
  expect(screen.getByRole('alert')).toHaveTextContent(problemText(PROBLEM));
  expect(hasPart(document.body, 'toast')).toBe(false);
});

test('shows a problem outside a form as a toast, once per answer', async () => {
  const { rerender } = render(
    <ToastProvider>
      <ProblemList problems={[PROBLEM]} />
    </ToastProvider>,
  );
  await expect(shownToast()).resolves.toHaveTextContent(problemText(PROBLEM));
  expect(screen.queryByRole('alert')).toBeNull();
  rerender(
    <ToastProvider>
      <ProblemList problems={[PROBLEM]} />
    </ToastProvider>,
  );
  expect(partsIn(document.body, 'toast')).toHaveLength(1);
});
