import { parseBasisPoints, parseCents, parseWholeNumber } from "#source/client/format.ts";

export function submittedForm(event: SubmitEvent): FormData {
  event.preventDefault();
  const form = event.currentTarget;
  return form instanceof HTMLFormElement ? new FormData(form) : new FormData();
}

export function formText(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

export function formQuery(form: FormData): URLSearchParams {
  const query = new URLSearchParams();
  for (const [name, value] of form.entries()) {
    if (typeof value === "string") {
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
