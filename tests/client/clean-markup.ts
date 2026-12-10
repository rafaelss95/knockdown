import { classProblems } from '#source/checks/class-rules.ts';
import { hrefProblems } from '#source/checks/href-rules.ts';
import { pageIdentifierProblems } from '#source/checks/identifier-rules.ts';
import { labelProblems } from '#source/checks/label-rules.ts';

export function markupProblems(markup: string): readonly string[] {
  const inlineStyles = /\sstyle="/u.test(markup) ? ['page.html has an inline style'] : [];
  return [
    inlineStyles,
    hrefProblems('page.html', markup),
    classProblems('page.html', markup),
    labelProblems('page.html', markup),
    pageIdentifierProblems('page.html', markup),
  ].flat();
}
