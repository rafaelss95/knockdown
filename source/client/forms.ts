import type { FormEvent } from 'react';
import { parseBasisPoints, parseCents, parseWholeNumber } from '#source/client/format.ts';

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

export function clearTypedFields(form: HTMLFormElement): void {
  for (const field of form.querySelectorAll('input')) {
    if (field.type === 'checkbox') {
      field.checked = false;
      continue;
    }
    field.value = '';
  }
  for (const field of form.querySelectorAll('textarea')) {
    field.value = '';
  }
}

export type FormSubmit = FormEvent<HTMLFormElement>;

type SubmitLike = {
  currentTarget: EventTarget | null;
  preventDefault: () => void;
};
