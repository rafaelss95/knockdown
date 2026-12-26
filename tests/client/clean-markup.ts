import { renderedMarkupProblems } from '#source/checks/rendered-markup';

const OPENING_TAG = /<[a-z][^<>]*>/gu;
const LIBRARY_MARKER =
  /\s(?:data-base-ui-[a-z-]+|data-side|data-orientation|aria-orientation|aria-owns|class="toast(?:-viewport)?")=?/u;
const LIBRARY_ATTRIBUTE = /\s(?:id|style)="[^"]*"/gu;
const LIBRARY_IDENTIFIER = /\sid="base-ui-[^"]*"/gu;
const MOTION_STYLE =
  /\sstyle="(?:\s*(?:opacity|transform|transform-origin|will-change|--accordion-panel-height|--accordion-panel-width|--collapsible-panel-height|--collapsible-panel-width):[^;"]*;?)+\s*"/gu;
const HIDDEN_LIBRARY_INPUT =
  /<input\b(?=[^<>]*\saria-hidden="true")(?=[^<>]*\stabindex="-1")[^<>]*>/gu;
const LIBRARY_CLOSE_BUTTON =
  /<span role="button" aria-label="Dismiss" style="clip-path: inset\(50%\);[^"]*">(?=<\/span>)/gu;

export function markupProblems(markup: string): ReadonlyArray<string> {
  return renderedMarkupProblems(authoredMarkup(markup));
}

function authoredMarkup(markup: string): string {
  return markup
    .replaceAll(HIDDEN_LIBRARY_INPUT, '')
    .replaceAll(LIBRARY_CLOSE_BUTTON, '<span>')
    .replaceAll(OPENING_TAG, (tag) =>
      LIBRARY_MARKER.test(tag) ? tag.replaceAll(LIBRARY_ATTRIBUTE, '') : tag,
    )
    .replaceAll(LIBRARY_IDENTIFIER, '')
    .replaceAll(MOTION_STYLE, '');
}
