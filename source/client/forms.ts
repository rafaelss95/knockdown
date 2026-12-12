import type { FormEvent } from 'react';
import type { FormSchema, FormValues } from '#source/contract/forms';
import { parseBasisPoints, parseCents, parseWholeNumber } from '#source/client/format';
import { formValues } from '#source/contract/forms';

export class FormError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(problems.join(', '));
    this.name = 'FormError';
    this.problems = problems;
  }
}

export function submittedForm(event: SubmitLike): FormData {
  event.preventDefault();
  const form = event.currentTarget;
  return form instanceof HTMLFormElement ? new FormData(form) : new FormData();
}

export function formText(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
}

export function formQuery(form: FormData): URLSearchParams {
  const query = new URLSearchParams();
  for (const [name, value] of form.entries()) {
    if (typeof value === 'string') {
      query.append(name, value);
    }
  }
  return query;
}

export function optionalCents(form: FormData, name: string): number | null {
  const text = formText(form, name);
  return text.length === 0 ? null : parseCents(text);
}

export function optionalBasisPoints(form: FormData, name: string): number | null {
  const text = formText(form, name);
  return text.length === 0 ? null : parseBasisPoints(text);
}

export function optionalWholeNumber(form: FormData, name: string): number | null {
  const text = formText(form, name);
  return text.length === 0 ? null : parseWholeNumber(text);
}

export function formTexts(form: FormData, name: string): readonly string[] {
  const texts: string[] = [];
  for (const value of form.getAll(name)) {
    if (typeof value === 'string') {
      texts.push(value);
    }
  }
  return texts;
}

export function centsOrZero(form: FormData, name: string): number | null {
  const text = formText(form, name);
  return text.length === 0 ? 0 : parseCents(text);
}

export type FormSubmit = FormEvent<HTMLFormElement>;

type SubmitLike = {
  readonly currentTarget: EventTarget | null;
  readonly preventDefault: () => void;
};

export function formRequest<Form extends FormSchema>(
  form: FormData,
  schema: Form,
): FormValues<Form> {
  return formValues(schema, (name) => formText(form, name));
}
