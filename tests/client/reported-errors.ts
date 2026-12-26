import { onTestFinished } from 'vitest';

export function reportedErrors(): ReadonlyArray<unknown> {
  const errors: unknown[] = [];
  const keep = (event: ErrorEvent): void => {
    errors.push(event.error);
  };
  addEventListener('error', keep);
  onTestFinished(() => {
    removeEventListener('error', keep);
  });
  return errors;
}
