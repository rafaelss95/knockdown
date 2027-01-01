import { within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { renderedMarkupProblems } from '#source/checks/rendered-markup';
import { copy } from '#source/client/copy';
import { privacyPagePath } from '#source/client/paths';
import { publicPage, publicPages } from '#source/client/public-page';
import { repositoryRoot } from '#tests/repository-root';
import { required } from '#tests/support/required';

const STYLESHEET = '/site/site.css';
const ADDRESS_PATTERN = /\s(?:href|src)="([^"]*)"/gu;
const PUBLIC_ADDRESS_PATTERN = /^\/(?:site\/[a-z.]+|favicon\.svg)?$/u;

test.each(publicPages)(
  'builds the public page at $path without a script or a file behind the sign-in',
  (content) => {
    const html = readFileSync(join(repositoryRoot(), 'source/client/index.html'), 'utf8');
    const markup = publicPage(html, content, STYLESHEET);
    const page = new DOMParser().parseFromString(markup, 'text/html');
    const shown = within(document.importNode(page.body, true));
    const addresses = [...markup.matchAll(ADDRESS_PATTERN)].map(([, address]) => address);
    expect(page.title).toBe(content.text.title);
    expect(shown.getByRole('heading', { level: 1 })).toHaveTextContent(content.text.title);
    expect(shown.getByTestId('brand-name')).toHaveTextContent(copy.app.productName);
    expect(shown.getAllByRole('heading', { level: 2 })).toHaveLength(content.text.sections.length);
    expect(page.scripts).toHaveLength(0);
    expect(addresses).toContain(STYLESHEET);
    expect(addresses.every((address) => PUBLIC_ADDRESS_PATTERN.test(required(address)))).toBe(true);
    expect(renderedMarkupProblems(markup)).toStrictEqual([]);
  },
);

test('the first public page leads to the policy', () => {
  const [home] = publicPages;
  expect(home.links.map((link) => link.href)).toContain(privacyPagePath());
});
