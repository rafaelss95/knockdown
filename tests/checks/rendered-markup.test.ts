import { expect, test } from 'vitest';
import { renderedMarkupProblems } from '#source/checks/rendered-markup';

const STATE_CLASS = ['class=', '"card ', 'is-open"'].join('');

test('checks the ids of a page against the references in that page', () => {
  const markup = [
    '<main id="content">',
    '<h2 id="bids-title">Bids</h2><section aria-labelledby="bids-title"></section>',
    '<label for="bid-amount">Amount</label><input id="bid-amount" name="amount" />',
    '<svg><path fill="url(#shade)" /><linearGradient id="shade" /></svg>',
    '<div id="ruler"></div>',
    '</main>',
  ].join('\n');
  expect(renderedMarkupProblems(markup)).toStrictEqual(['The page gives ruler an id']);
});

test('reports an id that a page gives twice', () => {
  const markup = [
    '<label for="amount">Amount</label><input id="amount" name="amount" />',
    '<label for="amount">Deposit</label><input id="amount" name="deposit" />',
  ].join('\n');
  expect(renderedMarkupProblems(markup)).toStrictEqual([
    'The page gives amount an id more than once',
  ]);
});

test('accepts a field with a label, a wrapping label, or an accessible name', () => {
  const markup = [
    '<label for="name">Name</label><input id="name" name="name" type="text" />',
    '<label><input name="kinds" type="checkbox" value="house" /> House</label>',
    '<select aria-label="Theme" name="theme"></select>',
    '<h2 id="notes-title">Notes</h2><textarea aria-labelledby="notes-title"></textarea>',
    '<input name="back" type="hidden" value="/groups" /><input type="submit" value="Save" />',
    '<label for="status">Status</label\n><select id="status" name="status"></select>',
    '<label for="reason">Reason</label\n><input id="reason" name="reason" type="text" />',
  ].join('\n');
  expect(renderedMarkupProblems(markup)).toStrictEqual([]);
});

test('reports a field that nothing names', () => {
  const markup = '<label for="other">Other</label><input name="name" />';
  expect(renderedMarkupProblems(markup)).toStrictEqual([
    'The page has a form field without a label: <input name="name" />',
  ]);
});

test('reports inline styles, state classes, and links that are relative or jump inside the page', () => {
  const markup = [
    '<a class="skip-link" href="#content"></a><a href="/lots"></a>',
    '<a href="https://example.test/"></a><a href="mailto:owner@example.test"></a>',
    '<a href="lots"></a><a href="#legacy"></a>',
    `<div ${STATE_CLASS} style="color: red"></div>`,
  ].join('\n');
  expect(renderedMarkupProblems(markup)).toStrictEqual([
    'The page has an inline style',
    'The page has a state class',
    'The page uses the relative href lots',
    'The page uses the hash href #legacy',
  ]);
});
