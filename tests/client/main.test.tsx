import { screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { namedPage } from '#source/client/named-page';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { repositoryRoot } from '#tests/repository-root';
import { required } from '#tests/support/required';

test('paints the same bar and brand from the page as the app does once it runs', async () => {
  const documentPath = join(repositoryRoot(), 'source/client/index.html');
  const page = new DOMParser().parseFromString(
    namedPage(readFileSync(documentPath, 'utf8')),
    'text/html',
  );
  serveLocalWorker();
  openApplication('/terms');
  await expect(screen.findByRole('heading', { level: 1 })).resolves.toBeVisible();
  const frame = page.querySelector('[data-root] > .shell > .app-bar > .app-bar-start');
  expect(frame?.children).toHaveLength(1);
  expect(drawingOf(frame)).toStrictEqual(drawingOf(appBar()));
});

function drawingOf(container: Element | null): Drawing {
  const brand = required(container?.querySelector('.brand'));
  return {
    look: brand.querySelector<HTMLElement>('.surface')?.dataset.look ?? null,
    name: brand.querySelector('.brand-name')?.textContent ?? null,
    paths: Array.from(brand.querySelectorAll('.vector path'), (path) =>
      path.getAttribute('d'),
    ).join(' '),
    viewBox: brand.querySelector('.vector')?.getAttribute('viewBox') ?? null,
  };
}

type Drawing = { look: string | null; name: string | null; paths: string; viewBox: string | null };
