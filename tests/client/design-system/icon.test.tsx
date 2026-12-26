import { render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { ArrowLeftIcon, CloseIcon } from '#source/client/design-system/icon';
import { Emphasis } from '#source/client/design-system/tone';
import { required } from '#tests/support/required';

const ICON_MODULE = join(process.cwd(), 'source', 'client', 'design-system', 'icon.tsx');

test('gives every icon of the set a path of its own', () => {
  const text = readFileSync(ICON_MODULE, 'utf8');
  const names = [...text.matchAll(/export function (?<name>\w+Icon)\(/gu)].map((match) =>
    required(match.groups?.name),
  );
  const paths = [...text.matchAll(/<IconPath\s+path="(?<path>[^"]+)"/gu)].map((match) =>
    required(match.groups?.path),
  );
  expect(names.length).toBeGreaterThan(0);
  expect(paths).toHaveLength(names.length);
  expect(new Set(paths).size).toBe(paths.length);
});

test('draws an icon hidden from screen readers with its tone', () => {
  const { container } = render(
    <>
      <ArrowLeftIcon />
      <CloseIcon tone={Emphasis.SOFT} />
    </>,
  );
  const [arrow, close] = container.querySelectorAll('svg');
  expect(arrow).toHaveAttribute('aria-hidden', 'true');
  expect(arrow?.querySelector('path')?.getAttribute('d')).not.toBe(
    close?.querySelector('path')?.getAttribute('d'),
  );
  expect(close).toHaveAttribute('data-tone', Emphasis.SOFT);
});
