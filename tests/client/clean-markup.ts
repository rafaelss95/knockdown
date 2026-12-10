import { classProblems } from '#source/checks/class-rules.ts';
import { hrefProblems } from '#source/checks/href-rules.ts';
import { pageIdentifierProblems } from '#source/checks/identifier-rules.ts';
import { labelProblems } from '#source/checks/label-rules.ts';

const openingTag = /<[a-z][^<>]*>/gu;
const libraryMarker = /\s(?:data-base-ui-[a-z-]+|data-side|aria-owns)=/u;
const libraryAttribute = /\s(?:id|style)="[^"]*"/gu;
const libraryIdentifier = /\sid="base-ui-[^"]*"/gu;

export function markupProblems(markup: string): readonly string[] {
  const authored = authoredMarkup(markup);
  const inlineStyles = /\sstyle="/u.test(authored) ? ['page.html has an inline style'] : [];
  return [
    inlineStyles,
    hrefProblems('page.html', authored),
    classProblems('page.html', authored),
    labelProblems('page.html', authored),
    pageIdentifierProblems('page.html', authored),
  ].flat();
}

function authoredMarkup(markup: string): string {
  return markup
    .replaceAll(openingTag, (tag) =>
      libraryMarker.test(tag) ? tag.replaceAll(libraryAttribute, '') : tag,
    )
    .replaceAll(libraryIdentifier, '');
}
