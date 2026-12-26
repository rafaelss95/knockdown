import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { lotOrderLabel } from '#source/client/texts/group-labels';
import { propertyKindLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  atLeastText,
  choiceSummary,
  emptySearchTitle,
  filterCountText,
  removeSearchText,
  sortText,
  stateNameOf,
} from '#source/client/texts/sentences';
import { HttpMethod } from '#source/contract/endpoints';
import { LotOrder } from '#source/domain/list-order';
import { PropertyKind } from '#source/domain/lot';
import { answerCalls } from '#tests/client/answer-calls';
import { markupProblems } from '#tests/client/clean-markup';
import {
  chooseOption,
  dialogClosed,
  loadedDialog,
  slide,
  toggleOptions,
  typeInto,
} from '#tests/client/controls';
import { openApplication } from '#tests/client/local-worker';
import { lotRows } from '#tests/client/lot-rows';
import { workerGroupWithHouse, workerGroupWithLots } from '#tests/client/worker-lots';
import { apiClient } from '#tests/support/api-client';
import { coastCity, sampleCity, sampleNeighborhood } from '#tests/support/fake';
import { sampleLot } from '#tests/support/ports';

const MINIMUM_BEDROOM_COUNT = 2;
const KIND_DISCOUNT_BEDROOM_FILTER_COUNT = 3;
const PLACE_FILTER_COUNT = 5;
const SAVED_SEARCH_NAME = 'Casas';
const CHEAP_PRICE_IN_CENTS = 5_000_000;
const DEAR_PRICE_IN_CENTS = 20_000_000;
const RANGE_TOP_IN_CENTS = 10_000_000;
const DISCOUNT_IN_BASIS_POINTS = 3000;

afterEach(() => {
  vi.useRealTimers();
});

test('filters and sorts the lots from the filters sheet', async () => {
  const { groupId } = await workerGroupWithLots([sampleLot()]);
  openApplication(`/groups/${groupId}`);
  fireEvent.click(await screen.findByRole('button', { name: screenCopy.filter.title }));
  const kinds = await screen.findByLabelText(screenCopy.property.kind);
  expect(screen.getByRole('checkbox', { name: screenCopy.filter.elevatorChip })).not.toBeChecked();
  await toggleKinds(kinds);
  slide(screenCopy.filter.minimumDiscount, DISCOUNT_IN_BASIS_POINTS);
  expect(screen.getByText('30%')).toBeInTheDocument();
  await chooseOption(
    screen.getByLabelText(screenCopy.filter.bedrooms),
    atLeastText(MINIMUM_BEDROOM_COUNT),
  );
  fireEvent.click(screen.getByRole('button', { name: screenCopy.filter.apply }));
  await waitFor(() => {
    expect(location.search).toBe('?kind=apartment&minimumDiscount=30&bedrooms=2');
  });
  await waitFor(() => {
    expect(lotRows()).toHaveLength(1);
  });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  await chooseOption(
    screen.getByRole('combobox', { name: screenCopy.filter.sort }),
    lotOrderLabel(LotOrder.DISCOUNT),
  );
  await waitFor(() => {
    expect(location.search).toBe('?kind=apartment&minimumDiscount=30&bedrooms=2&order=discount');
  });
  expect(screen.getByRole('combobox', { name: screenCopy.filter.sort })).toHaveTextContent(
    sortText(lotOrderLabel(LotOrder.DISCOUNT)),
  );
  fireEvent.click(
    screen.getByRole('button', { name: filterCountText(KIND_DISCOUNT_BEDROOM_FILTER_COUNT) }),
  );
  const kindChoice = await screen.findByLabelText(screenCopy.property.kind);
  expect(kindChoice).toHaveTextContent(propertyKindLabel(PropertyKind.APARTMENT));
  await toggleOptions(kindChoice, [
    propertyKindLabel(PropertyKind.APARTMENT),
    propertyKindLabel(PropertyKind.HOUSE),
  ]);
  fireEvent.click(screen.getByRole('button', { name: screenCopy.filter.apply }));
  await expect(screen.findByText(screenCopy.filter.empty)).resolves.toBeVisible();
  expect(location.search).toBe('?kind=house&minimumDiscount=30&bedrooms=2&order=discount');
});

async function toggleKinds(kinds: HTMLElement): Promise<void> {
  await toggleOptions(kinds, [propertyKindLabel(PropertyKind.LAND)]);
  expect(screen.queryByRole('checkbox', { name: screenCopy.filter.elevatorChip })).toBeNull();
  expect(screen.queryByLabelText(screenCopy.property.floor)).toBeNull();
  await toggleOptions(kinds, [
    propertyKindLabel(PropertyKind.LAND),
    propertyKindLabel(PropertyKind.APARTMENT),
  ]);
  expect(screen.getByRole('checkbox', { name: screenCopy.filter.elevatorChip })).not.toBeChecked();
  await toggleOptions(kinds, [
    propertyKindLabel(PropertyKind.HOUSE),
    propertyKindLabel(PropertyKind.LAND),
  ]);
  expect(kinds).toHaveTextContent(
    choiceSummary([
      propertyKindLabel(PropertyKind.APARTMENT),
      propertyKindLabel(PropertyKind.HOUSE),
      propertyKindLabel(PropertyKind.LAND),
    ]),
  );
  await toggleOptions(kinds, [propertyKindLabel(PropertyKind.COMMERCIAL)]);
  expect(kinds).toHaveTextContent(
    choiceSummary([
      propertyKindLabel(PropertyKind.APARTMENT),
      propertyKindLabel(PropertyKind.HOUSE),
      propertyKindLabel(PropertyKind.LAND),
      propertyKindLabel(PropertyKind.COMMERCIAL),
    ]),
  );
  await toggleOptions(kinds, [
    propertyKindLabel(PropertyKind.HOUSE),
    propertyKindLabel(PropertyKind.LAND),
    propertyKindLabel(PropertyKind.COMMERCIAL),
  ]);
}

test('filters by state, cities, neighborhoods, garage, and floor and clears the search', async () => {
  const { groupId } = await workerGroupWithLots([sampleLot()]);
  openApplication(`/groups/${groupId}?city=${encoded(coastCity)}`);
  fireEvent.click(await screen.findByRole('button', { name: filterCountText(1) }));
  const sheet = await loadedDialog(
    await screen.findByRole('dialog', { name: screenCopy.filter.title }),
  );
  expect(within(sheet).getByLabelText(screenCopy.address.city)).toHaveTextContent(coastCity);
  await chooseOption(within(sheet).getByLabelText(screenCopy.address.state), stateNameOf('TO'));
  expect(within(sheet).getByLabelText(screenCopy.address.city)).toHaveTextContent(
    screenCopy.filter.anyChoice,
  );
  await toggleOptions(within(sheet).getByLabelText(screenCopy.address.city), [sampleCity]);
  await toggleOptions(within(sheet).getByLabelText(screenCopy.address.neighborhood), [
    sampleNeighborhood,
  ]);
  expect(within(sheet).getByLabelText(screenCopy.address.neighborhood)).toHaveTextContent(
    sampleNeighborhood,
  );
  await chooseOption(within(sheet).getByLabelText(screenCopy.property.garage), atLeastText(1));
  typeInto(within(sheet).getByLabelText(screenCopy.property.floor), '2');
  fireEvent.click(within(sheet).getByRole('button', { name: screenCopy.filter.apply }));
  await waitFor(() => {
    expect(location.search).toBe(
      `?state=TO&city=${encoded(sampleCity)}&neighborhood=${encoded(sampleNeighborhood)}&parking=1&floor=2`,
    );
  });
  await waitFor(() => {
    expect(lotRows()).toHaveLength(1);
  });
  expect(screen.getByRole('button', { name: filterCountText(PLACE_FILTER_COUNT) })).toBeVisible();
  expect(screen.getByRole('searchbox', { name: screenCopy.filter.search })).toHaveValue('');
  typeInto(screen.getByRole('searchbox', { name: screenCopy.filter.search }), ' 10000 ');
  fireEvent.click(screen.getByRole('button', { name: screenCopy.filter.submit }));
  await waitFor(() => {
    expect(location.search).toBe(
      `?state=TO&city=${encoded(sampleCity)}&neighborhood=${encoded(sampleNeighborhood)}&search=10000&parking=1&floor=2`,
    );
  });
  await waitFor(() => {
    expect(lotRows()).toHaveLength(1);
  });
  fireEvent.click(screen.getByRole('button', { name: screenCopy.filter.clearSearch }));
  await waitFor(() => {
    expect(location.search).toBe(
      `?state=TO&city=${encoded(sampleCity)}&neighborhood=${encoded(sampleNeighborhood)}&parking=1&floor=2`,
    );
  });
  expect(screen.queryByRole('button', { name: screenCopy.filter.clearSearch })).toBeNull();
});

test('says when the search finds no lot and clears only the search', async () => {
  const { groupId } = await workerGroupWithLots([sampleLot()]);
  openApplication(`/groups/${groupId}?kind=apartment&search=inexistente`);
  await expect(screen.findByText(emptySearchTitle('inexistente'))).resolves.toBeVisible();
  expect(screen.getByText(screenCopy.filter.emptySearchHelp)).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.click(screen.getByRole('link', { name: screenCopy.filter.clearSearch }));
  await waitFor(() => {
    expect(location.search).toBe('?kind=apartment');
  });
  await waitFor(() => {
    expect(lotRows()).toHaveLength(1);
  });
});

test('saves a search for the person on this device and removes it', async () => {
  const { groupId } = await workerGroupWithHouse();
  openApplication(`/groups/${groupId}?kind=house`);
  fireEvent.click(await screen.findByRole('button', { name: screenCopy.search.title }));
  await expect(screen.findByText(screenCopy.search.empty)).resolves.toBeVisible();
  fireEvent.click(screen.getByRole('menuitem', { name: screenCopy.search.add }));
  const dialog = await loadedDialog(
    await screen.findByRole('dialog', { name: screenCopy.search.add }),
  );
  typeInto(within(dialog).getByLabelText(screenCopy.search.name), SAVED_SEARCH_NAME);
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await expect(screen.findByText(screenCopy.search.saved)).resolves.toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: screenCopy.search.title }));
  await expect(screen.findByRole('menuitem', { name: SAVED_SEARCH_NAME })).resolves.toHaveAttribute(
    'href',
    `/groups/${groupId}?kind=house`,
  );
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.click(screen.getByRole('menuitem', { name: copy.action.remove }));
  const confirm = await screen.findByRole('alertdialog', { name: screenCopy.search.remove });
  fireEvent.click(within(confirm).getByRole('button', { name: copy.action.confirm }));
  await expect(screen.findByText(screenCopy.search.removed)).resolves.toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: screenCopy.search.title }));
  await expect(screen.findByText(screenCopy.search.empty)).resolves.toBeVisible();
});

test('tells when a search could not be saved or removed and lets the removal be dropped', async () => {
  const { groupId, worker } = await workerGroupWithLots([sampleLot()]);
  await apiClient(worker.ports).post(`/api/groups/${groupId}/searches`, {
    name: SAVED_SEARCH_NAME,
    query: 'kind=house',
  });
  answerCalls({ method: HttpMethod.POST, path: '/searches' }, () =>
    Promise.resolve(Response.json({ problems: [] }, { status: 500 })),
  );
  openApplication(`/groups/${groupId}`);
  fireEvent.click(await screen.findByRole('button', { name: screenCopy.search.title }));
  fireEvent.click(await screen.findByRole('menuitem', { name: copy.action.remove }));
  const confirm = await screen.findByRole('alertdialog', { name: screenCopy.search.remove });
  expect(confirm).toHaveTextContent(removeSearchText(SAVED_SEARCH_NAME));
  fireEvent.click(within(confirm).getByRole('button', { name: copy.action.cancel }));
  await dialogClosed();
  fireEvent.click(screen.getByRole('button', { name: screenCopy.search.title }));
  fireEvent.click(await screen.findByRole('menuitem', { name: copy.action.remove }));
  const again = await screen.findByRole('alertdialog', { name: screenCopy.search.remove });
  fireEvent.click(within(again).getByRole('button', { name: copy.action.confirm }));
  await expect(screen.findByText(screenCopy.search.removeFailed)).resolves.toBeVisible();
  fireEvent.click(within(again).getByRole('button', { name: copy.action.cancel }));
  await dialogClosed();
  fireEvent.click(screen.getByRole('button', { name: screenCopy.search.title }));
  fireEvent.click(await screen.findByRole('menuitem', { name: screenCopy.search.add }));
  const dialog = await loadedDialog(
    await screen.findByRole('dialog', { name: screenCopy.search.add }),
  );
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  typeInto(within(dialog).getByLabelText(screenCopy.search.name), 'Terrenos');
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await expect(screen.findByText(screenCopy.search.saveFailed)).resolves.toBeVisible();
  expect(within(dialog).getByLabelText(screenCopy.search.name)).toHaveValue('Terrenos');
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.cancel }));
  await dialogClosed();
});

test('filters the lots by a price range and shows the chosen values', async () => {
  const { groupId } = await workerGroupWithLots([
    sampleLot({ priceInCents: CHEAP_PRICE_IN_CENTS, sourceIdentifier: 'cheap' }),
    sampleLot({ priceInCents: DEAR_PRICE_IN_CENTS, sourceIdentifier: 'dear' }),
  ]);
  openApplication(`/groups/${groupId}`);
  fireEvent.click(await screen.findByRole('button', { name: screenCopy.filter.title }));
  const highest = await screen.findByRole('slider', { name: screenCopy.filter.maximumPrice });
  expect(highest).toHaveValue(String(DEAR_PRICE_IN_CENTS));
  slide(screenCopy.filter.maximumPrice, RANGE_TOP_IN_CENTS);
  expect(screen.getByText(/R\$\s50\.000 a R\$\s100\.000/u)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: screenCopy.filter.apply }));
  await waitFor(() => {
    expect(location.search).toBe('?maximumPrice=100000');
  });
  await waitFor(() => {
    expect(lotRows()).toHaveLength(1);
  });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

function encoded(text: string): string {
  return new URLSearchParams({ text }).toString().slice('text='.length);
}
