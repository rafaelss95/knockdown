import type { Person } from "#source/application/ports.ts";
import type { SafeHtml } from "#source/adapters/http/html.ts";
import { copy } from "#source/adapters/http/copy.ts";
import { markup } from "#source/adapters/http/html.ts";

export enum Theme {
  DARK = "dark",
  LIGHT = "light",
  SYSTEM = "system",
}

export function page(frame: PageFrame, body: SafeHtml): string {
  return `<!doctype html>${
    markup`<html data-theme="${frame.theme}" lang="en">
      <head>
        <meta charset="utf-8" />
        <meta content="width=device-width, initial-scale=1" name="viewport" />
        <title>${frame.title} · Knockdown</title>
        <link href="/styles/main.css" rel="stylesheet" />
        <script src="/client/ruler.js" type="module"></script>
      </head>
      <body class="application">
        <a class="skip-link" href="#content">${copy.skipLink}</a>
        <header class="top">
          <a class="logo" href="/"><span class="logo-mark"></span>Knockdown</a>
          ${navigation(frame)}
          <form action="/theme" class="theme-form" method="post">
            <input name="back" type="hidden" value="${frame.path}" />
            <button aria-label="${copy.theme}" class="icon-button" type="submit">◐</button>
          </form>
        </header>
        <main class="content" id="content">${body}</main>
        <footer class="footer">${frame.person == null ? "" : frame.person.email}</footer>
      </body>
    </html>`.text
  }`;
}

function navigation(frame: PageFrame): SafeHtml {
  if (frame.groupId == null) {
    return markup`<nav class="links"><a href="/groups">${copy.groups}</a></nav>`;
  }
  const base = `/groups/${frame.groupId}`;
  return markup`<nav class="links">
    <a href="${base}">${copy.opportunities}</a>
    <a href="${base}/board">${copy.board}</a>
    <a href="${base}/import">${copy.import}</a>
    <a href="${base}/settings">${copy.members}</a>
  </nav>`;
}

export type PageFrame = {
  groupId: string | null;
  path: string;
  person: Person | null;
  theme: Theme;
  title: string;
};

export function messageBody(title: string, lines: readonly string[]): SafeHtml {
  return markup`<section class="panel"><h1>${title}</h1>${lines.map((line) => markup`<p>${line}</p>`)}<p><a href="/">${"Knockdown"}</a></p></section>`;
}
