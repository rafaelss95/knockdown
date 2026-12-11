import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';

test('draws every icon of the set with its own path', () => {
  const paths = new Set<string>();
  for (const kind of Object.values(IconKind)) {
    const { container, unmount } = render(<Icon kind={kind} />);
    const path = container.querySelector('path')?.getAttribute('d') ?? '';
    expect(path.length).toBeGreaterThan(0);
    paths.add(path);
    unmount();
  }
  expect(paths.size).toBe(Object.values(IconKind).length);
});
