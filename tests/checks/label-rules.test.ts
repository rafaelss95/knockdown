import { expect, test } from 'vitest';
import { labelProblems } from '#source/checks/label-rules';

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
  expect(labelProblems('page.html', markup)).toStrictEqual([]);
});

test('reports a field that nothing names', () => {
  const markup = '<label for="other">Other</label><input id="name" name="name" />';
  expect(labelProblems('page.html', markup)).toStrictEqual([
    'page.html has a form field without a label: <input id="name" name="name" />',
  ]);
  expect(labelProblems('page.ts', markup)).toStrictEqual([]);
});
