import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { lotPlace } from '#source/client/lot-facts-text';
import { propertyKindLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { selectLotText } from '#source/client/texts/sentences';
import { PropertyKind } from '#source/domain/lot';
import { dialogClosed, loadedDialog } from '#tests/client/controls';
import { HeldObserver, reachListEnd } from '#tests/client/held-observer';
import { openApplication } from '#tests/client/local-worker';
import { smallScreen } from '#tests/client/small-screen';
import { workerGroupWithLots } from '#tests/client/worker-lots';
import { fakeAddresses } from '#tests/support/fake';
import { sampleLot } from '#tests/support/ports';

vi.mock(import('#source/client/lot-facts-text'), { spy: true });

const PAGE_LOT_COUNT = 50;
const NEXT_PAGE_LOT_COUNT = 2;
const streets = fakeAddresses(PAGE_LOT_COUNT + NEXT_PAGE_LOT_COUNT);
const layouts = [
  { name: 'table', prepare: () => null, rowSelector: 'tr.sheet-row' },
  { name: 'cards', prepare: smallScreen, rowSelector: 'li.media-card' },
];

async function openedFirstPage(rowSelector: string): Promise<void> {
  const lots = streets.map((address, index) =>
    sampleLot({ address, sourceIdentifier: `lot-${String(index)}` }),
  );
  const { groupId } = await workerGroupWithLots(lots);
  vi.stubGlobal('IntersectionObserver', HeldObserver);
  openApplication(`/groups/${groupId}`);
  await shownLots(rowSelector, PAGE_LOT_COUNT);
}

async function shownLots(rowSelector: string, count: number): Promise<void> {
  await waitFor(() => {
    expect(document.querySelectorAll(rowSelector)).toHaveLength(count);
  });
}

function countRenders(): RenderCount {
  const drawn = vi.mocked(lotPlace);
  drawn.mockClear();
  return () => drawn.mock.calls.length;
}

test.each(layouts)(
  'draws only the new lots of the $name when the next page arrives',
  async ({ prepare, rowSelector }) => {
    prepare();
    await openedFirstPage(rowSelector);
    const renderCount = countRenders();
    await waitFor(reachListEnd);
    await shownLots(rowSelector, PAGE_LOT_COUNT + NEXT_PAGE_LOT_COUNT);
    expect(renderCount()).toBe(NEXT_PAGE_LOT_COUNT);
  },
);

test.each(layouts)(
  'draws no lot of the $name again when the filters open and close',
  async ({ prepare, rowSelector }) => {
    prepare();
    await openedFirstPage(rowSelector);
    const renderCount = countRenders();
    fireEvent.click(screen.getByRole('button', { name: screenCopy.filter.title }));
    const sheet = await loadedDialog(
      await screen.findByRole('dialog', { name: screenCopy.filter.title }),
    );
    fireEvent.click(within(sheet).getByRole('button', { name: copy.action.cancel }));
    await dialogClosed();
    expect(renderCount()).toBe(0);
  },
);

test.each(layouts)(
  'draws only the chosen lot of the $name again when one is chosen',
  async ({ prepare, rowSelector }) => {
    prepare();
    await openedFirstPage(rowSelector);
    fireEvent.click(screen.getByRole('button', { name: copy.action.select }));
    const [street = ''] = streets;
    const check = await screen.findByRole('checkbox', {
      name: selectLotText(`${propertyKindLabel(PropertyKind.APARTMENT)} · ${street}`),
    });
    const renderCount = countRenders();
    fireEvent.click(check);
    expect(check).toBeChecked();
    expect(renderCount()).toBe(1);
  },
);

type RenderCount = () => number;
