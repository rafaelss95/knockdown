import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { lotPlace } from '#source/client/lot-facts-text';
import { propertyKindLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { selectedLotsText, selectLotText } from '#source/client/texts/sentences';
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
const FIRST_SHOWN_COUNT = 12;
const KEPT_COUNT = 14;
const KEPT_PREFIX = 'kept';
const LEFT_PREFIX = 'left';
const ROW_SELECTOR = 'tr.sheet-row';
const streets = fakeAddresses(PAGE_LOT_COUNT + NEXT_PAGE_LOT_COUNT);
const layouts = [
  { name: 'table', prepare: () => null, rowSelector: ROW_SELECTOR },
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

async function groupToFilter(): Promise<string> {
  const lots = streets.map((address, index) =>
    sampleLot({
      address,
      sourceIdentifier: `${index < KEPT_COUNT ? KEPT_PREFIX : LEFT_PREFIX}-${String(index)}`,
    }),
  );
  const { groupId } = await workerGroupWithLots(lots);
  return groupId;
}

function watchRows(): RowWatch {
  const watch: RowWatch = { counts: new Set(), leftTexts: new Set() };
  const record = (): void => {
    const rows = [...document.querySelectorAll(ROW_SELECTOR)];
    if (rows.length > 0) {
      watch.counts.add(rows.length);
    }
    for (const row of rows) {
      const text = row.textContent ?? '';
      if (text.includes(LEFT_PREFIX)) {
        watch.leftTexts.add(text);
      }
    }
  };
  new MutationObserver(record).observe(document.body, { childList: true, subtree: true });
  return watch;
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
    reachListEnd();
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

test('shows the first lots before the rest of the page', async () => {
  const groupId = await groupToFilter();
  const watch = watchRows();
  openApplication(`/groups/${groupId}`);
  await shownLots(ROW_SELECTOR, PAGE_LOT_COUNT);
  expect([...watch.counts]).toEqual([FIRST_SHOWN_COUNT, PAGE_LOT_COUNT]);
});

test('leaves no lot of the old result on the screen when the filter changes', async () => {
  const groupId = await groupToFilter();
  openApplication(`/groups/${groupId}`);
  await shownLots(ROW_SELECTOR, PAGE_LOT_COUNT);
  const workerFetch = globalThis.fetch;
  const gate = Promise.withResolvers<null>();
  vi.stubGlobal('fetch', async (input: string, options?: RequestInit) => {
    await gate.promise;
    return workerFetch(input, options);
  });
  fireEvent.input(screen.getByRole('searchbox', { name: screenCopy.filter.search }), {
    target: { value: KEPT_PREFIX },
  });
  fireEvent.click(screen.getByRole('button', { name: screenCopy.filter.submit }));
  await shownLots(ROW_SELECTOR, 0);
  const watch = watchRows();
  gate.resolve(null);
  await shownLots(ROW_SELECTOR, KEPT_COUNT);
  expect([...watch.leftTexts]).toEqual([]);
  expect([...watch.counts]).toEqual([FIRST_SHOWN_COUNT, KEPT_COUNT]);
});

test('opens the selection bar before the lots change', async () => {
  const groupId = await groupToFilter();
  openApplication(`/groups/${groupId}`);
  await shownLots(ROW_SELECTOR, PAGE_LOT_COUNT);
  const checkCounts = new Set<number>();
  new MutationObserver(() => {
    if (screen.queryByText(selectedLotsText(0)) != null) {
      checkCounts.add(document.querySelectorAll('.stretched-checkbox').length);
    }
  }).observe(document.body, { childList: true, subtree: true });
  screen.getByRole('button', { name: copy.action.select }).click();
  await shownLots('.stretched-checkbox', PAGE_LOT_COUNT);
  expect([...checkCounts]).toEqual([0, PAGE_LOT_COUNT]);
});

type RenderCount = () => number;

type RowWatch = { counts: Set<number>; leftTexts: Set<string> };
