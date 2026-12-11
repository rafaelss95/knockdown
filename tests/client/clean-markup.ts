import { classProblems } from '#source/checks/class-rules.ts';
import { hrefProblems } from '#source/checks/href-rules.ts';
import { pageIdentifierProblems } from '#source/checks/identifier-rules.ts';
import { labelProblems } from '#source/checks/label-rules.ts';

const openingTag = /<[a-z][^<>]*>/gu;
const libraryMarker =
  /\s(?:data-base-ui-[a-z-]+|data-side|data-orientation|aria-orientation|aria-owns|class="toast(?:-viewport)?")=?/u;
const libraryAttribute = /\s(?:id|style)="[^"]*"/gu;
const libraryIdentifier = /\sid="base-ui-[^"]*"/gu;
const motionStyle =
  /\sstyle="(?:\s*(?:opacity|transform|transform-origin|will-change|--accordion-panel-height|--accordion-panel-width|--collapsible-panel-height|--collapsible-panel-width):[^;"]*;?)+\s*"/gu;
const hiddenLibraryInput =
  /<input\b(?=[^<>]*\saria-hidden="true")(?=[^<>]*\stabindex="-1")[^<>]*>/gu;
const libraryCloseButton =
  /<span role="button" aria-label="Dismiss" style="clip-path: inset\(50%\);[^"]*">(?=<\/span>)/gu;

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
    .replaceAll(hiddenLibraryInput, '')
    .replaceAll(libraryCloseButton, '<span>')
    .replaceAll(openingTag, (tag) =>
      libraryMarker.test(tag) ? tag.replaceAll(libraryAttribute, '') : tag,
    )
    .replaceAll(libraryIdentifier, '')
    .replaceAll(motionStyle, '');
}
