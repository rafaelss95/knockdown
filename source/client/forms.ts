export function submittedForm(event: SubmitEvent): FormData {
  event.preventDefault();
  const form = event.currentTarget;
  return form instanceof HTMLFormElement ? new FormData(form) : new FormData();
}

export function formText(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}
