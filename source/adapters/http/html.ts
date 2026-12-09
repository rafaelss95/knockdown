const escapes: Readonly<Record<string, string>> = {
  '"': "&quot;",
  "&": "&amp;",
  "'": "&#39;",
  "<": "&lt;",
  ">": "&gt;",
};

export class SafeHtml {
  readonly text: string;

  constructor(text: string) {
    this.text = text;
  }

  toString(): string {
    return this.text;
  }
}

export function escapeHtml(text: string): string {
  return text.replaceAll(/["&'<>]/gu, (character) => escapes[character] ?? character);
}

export function markup(strings: TemplateStringsArray, ...values: readonly HtmlValue[]): SafeHtml {
  let text = strings[0] ?? "";
  for (const [index, item] of values.entries()) {
    text += render(item) + (strings[index + 1] ?? "");
  }
  return new SafeHtml(text);
}

export function join(items: readonly SafeHtml[]): SafeHtml {
  return new SafeHtml(items.map((item) => item.text).join(""));
}

function render(item: HtmlValue): string {
  if (item instanceof SafeHtml) {
    return item.text;
  }
  if (Array.isArray(item)) {
    return item.map((entry: HtmlValue) => render(entry)).join("");
  }
  if (item == null || item === false) {
    return "";
  }
  return escapeHtml(String(item));
}

export type HtmlValue = SafeHtml | boolean | number | string | null | readonly HtmlValue[];
