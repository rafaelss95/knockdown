import { expect, test } from 'vitest';
import { pageIdentifierProblems } from '#source/checks/identifier-rules';

test('checks the ids of a rendered page against the references in that page', () => {
  const markup = [
    '<main id="content">',
    '<h2 id="bids-title">Bids</h2><section aria-labelledby="bids-title"></section>',
    '<label for="bid-amount">Amount</label><input id="bid-amount" name="amount" />',
    '<div id="ruler"></div>',
    '</main>',
  ].join('\n');
  expect(pageIdentifierProblems('page.html', markup)).toStrictEqual([
    'page.html gives ruler an id',
  ]);
});

test('reports an id that a rendered page gives twice', () => {
  const markup = [
    '<label for="amount">Amount</label><input id="amount" name="amount" />',
    '<label for="amount">Deposit</label><input id="amount" name="deposit" />',
  ].join('\n');
  expect(pageIdentifierProblems('page.html', markup)).toStrictEqual([
    'page.html gives amount an id more than once',
  ]);
});
