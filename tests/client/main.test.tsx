import { screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { namedPage } from '#source/client/named-page';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { repositoryRoot } from '#tests/repository-root';

const PATH_PATTERN = /\sd="([^"]*)"/gu;

test('paints the same bar and brand from the page as the app does once it runs', async () => {
  const documentPath = join(repositoryRoot(), 'source/client/index.html');
  const page = new DOMParser().parseFromString(
    namedPage(readFileSync(documentPath, 'utf8')),
    'text/html',
  );
  serveLocalWorker();
  openApplication('/terms');
  await expect(screen.findByRole('heading', { level: 1 })).resolves.toBeVisible();
  const bar = within(document.importNode(page.body, true)).getByTestId('app-bar');
  expect(bar.firstElementChild?.children).toHaveLength(1);
  expect(drawingOf(bar)).toStrictEqual(drawingOf(appBar()));
});

function drawingOf(bar: HTMLElement): Drawing {
  const brand = within(within(bar).getByTestId('brand'));
  const drawing = brand.getByTestId('vector');
  return {
    look: drawing.parentElement?.dataset.look ?? null,
    name: brand.getByTestId('brand-name').textContent,
    paths: [...drawing.innerHTML.matchAll(PATH_PATTERN)].map(([, path]) => path).join(' '),
    viewBox: drawing.getAttribute('viewBox'),
  };
}

type Drawing = { look: string | null; name: string | null; paths: string; viewBox: string | null };
