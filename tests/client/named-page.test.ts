import { within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { namedPage } from '#source/client/named-page';
import { repositoryRoot } from '#tests/repository-root';

test('the first page takes its title and its brand from the copy', () => {
  const html = readFileSync(join(repositoryRoot(), 'source/client/index.html'), 'utf8');
  const page = new DOMParser().parseFromString(namedPage(html), 'text/html');
  expect(page.title).toBe(copy.app.firstTitle);
  expect(within(document.importNode(page.body, true)).getByTestId('brand-name')).toHaveTextContent(
    copy.app.productName,
  );
});
