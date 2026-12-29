import type { PublicText } from '#source/client/texts/public-pages';
import { formatCalendarDate } from '#source/client/format';
import { namedPage } from '#source/client/named-page';
import { aboutPagePath, homePath, privacyPagePath } from '#source/client/paths';
import { aboutText, privacyText, privacyUpdatedText } from '#source/client/texts/public-pages';

const HEADER_END = '</header>';
const LOADED_FILES_PATTERN = /\s*<(?:link as="font"[^>]*|script[^>]*><\/script)>/gu;
const PRIVACY_UPDATED_ON = '2026-12-28';
const TITLE_PATTERN = /<title>[^<]*<\/title>/u;
export const publicPages = [
  {
    links: [
      { href: homePath(), text: aboutText.enter },
      { href: privacyPagePath(), text: privacyText.title },
    ],
    note: aboutText.note,
    path: aboutPagePath(),
    text: aboutText,
  },
  {
    links: [{ href: aboutPagePath(), text: privacyText.backLink }],
    note: privacyUpdatedText(formatCalendarDate(PRIVACY_UPDATED_ON)),
    path: privacyPagePath(),
    text: privacyText,
  },
] as const satisfies ReadonlyArray<PublicPage>;

export function publicPage(html: string, page: PublicPage, stylesheet: string): string {
  return namedPage(html)
    .replaceAll(LOADED_FILES_PATTERN, '')
    .replace(
      TITLE_PATTERN,
      `<title>${page.text.title}</title><meta content="${page.text.description}" name="description" /><link href="${stylesheet}" rel="stylesheet" />`,
    )
    .replace(HEADER_END, `${HEADER_END}<main class="content">${sheet(page)}</main>`);
}

function sheet(page: PublicPage): string {
  const sections = page.text.sections.map(
    (section) =>
      `<section class="stack" data-direction="column" data-gap="small"><h2 class="text" data-size="large">${section.title}</h2>${section.paragraphs.map((text) => paragraph(text, 'medium')).join('')}</section>`,
  );
  const links = page.links.map(
    (link) => `<a class="inline-link" href="${link.href}">${link.text}</a>`,
  );
  return [
    '<article class="surface" data-look="reading">',
    `<header class="stack" data-direction="column" data-gap="small"><h1 class="text" data-size="display" data-weight="bold">${page.text.title}</h1>${paragraph(page.note, 'tiny')}</header>`,
    ...sections,
    `<nav class="stack" data-direction="column" data-gap="small">${links.join('')}</nav>`,
    '</article>',
  ].join('');
}

function paragraph(text: string, size: string): string {
  return `<p class="text" data-size="${size}" data-tone="soft">${text}</p>`;
}

export type PublicPage = {
  links: ReadonlyArray<PublicPageLink>;
  note: string;
  path: string;
  text: PublicText;
};

type PublicPageLink = { href: string; text: string };
