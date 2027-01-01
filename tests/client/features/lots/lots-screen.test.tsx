import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { runDailyJob } from '#source/application/funnel-automation';
import { copy, pageTitle } from '#source/client/copy';
import { importPath } from '#source/client/paths';
import {
  activityLabel,
  funnelColumnLabel,
  lotActionsLabel,
  outcomeLabel,
} from '#source/client/texts/group-labels';
import { propertyKindLabel } from '#source/client/texts/lot-labels';
import { problemTexts } from '#source/client/texts/problem-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  archiveText,
  archiveTitle,
  archivedDoneText,
  moveLotsTitle,
  movedLotsText,
} from '#source/client/texts/selection-texts';
import { notificationTitle } from '#source/client/texts/sentences';
import { HttpMethod } from '#source/contract/endpoints';
import { ActivityKind } from '#source/contract/shared';
import { DecisionOutcome } from '#source/domain/decision';
import { FunnelColumn } from '#source/domain/funnel';
import { PropertyKind } from '#source/domain/lot';
import { answerCalls } from '#tests/client/answer-calls';
import { markupProblems } from '#tests/client/clean-markup';
import { chooseOption, loadedDialog, openDialog, startingWith } from '#tests/client/controls';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { lotRows } from '#tests/client/lot-rows';
import { roleAround } from '#tests/client/parts';
import { ReachedObserver } from '#tests/client/reached-observer';
import { workerGroup, workerGroupWithHouse, workerGroupWithLots } from '#tests/client/worker-lots';
import { apiClient, joinGroup, newGroupPath, newHouse } from '#tests/support/api-client';
import { FIRST_EMAIL, referenceDeal } from '#tests/support/deal-setup';
import { SAMPLE_CITY, SAMPLE_GROUP_NAME, SAMPLE_STREET_ADDRESS } from '#tests/support/fake';
import { numberedLots, SAMPLE_ADDRESS, sampleLot } from '#tests/support/ports';
import { required } from '#tests/support/required';

const LONG_LIST_COUNT = 52;
const NEXT_PAGE_TIMEOUT_IN_MILLISECONDS = 3000;
const RETRY_DELAY_IN_MILLISECONDS = 2000;
const RETRY_TEST_TIMEOUT_IN_MILLISECONDS = 15_000;
const CEILING_PART_INDEX = 2;
const RULER_PART_COUNT = 4;
const PHOTO_LINK = 'https://venda-imoveis.caixa.gov.br/fotos/F100000000000121.jpg';

afterEach(() => {
  vi.useRealTimers();
});

async function openedLongList(): Promise<void> {
  const groupId = await longListGroup();
  vi.stubGlobal('IntersectionObserver', ReachedObserver);
  openApplication(`/groups/${groupId}`);
  await waitFor(
    () => {
      expect(lotRows()).toHaveLength(LONG_LIST_COUNT);
    },
    { timeout: NEXT_PAGE_TIMEOUT_IN_MILLISECONDS },
  );
}

async function longListGroup(): Promise<string> {
  const { groupId } = await workerGroupWithLots(numberedLots(LONG_LIST_COUNT));
  return groupId;
}

test('starts an empty group with the way to add a lot', async () => {
  const { groupId } = await workerGroup();
  openApplication(`/groups/${groupId}`);
  await expect(screen.findByRole('heading', { level: 1 })).resolves.toHaveTextContent(
    copy.lot.title,
  );
  expect(screen.getByRole('heading', { level: 2, name: SAMPLE_GROUP_NAME })).toBeVisible();
  expect(screen.getByText(copy.lot.empty)).toBeVisible();
  expect(within(appBar()).getByRole('link', { name: copy.lot.title })).toHaveAttribute(
    'href',
    `/groups/${groupId}`,
  );
  expect(document.title).toBe(pageTitle(copy.lot.title));
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  const manual = await openDialog(document.body, copy.lot.add);
  expect(within(manual).getByText(copy.lot.addHelp)).toBeVisible();
});

test('asks for the link when save is pressed early in the lot dialog', async () => {
  const { groupId } = await workerGroup();
  openApplication(`/groups/${groupId}`);
  await screen.findByRole('heading', { level: 1, name: copy.lot.title });
  const manual = await openDialog(document.body, copy.lot.add);
  expect(within(manual).queryByLabelText(screenCopy.address.street)).toBeNull();
  fireEvent.click(within(manual).getByRole('button', { name: copy.action.save }));
  await expect(within(manual).findByRole('alert')).resolves.toHaveTextContent(
    required(problemTexts['link-missing']),
  );
  expect(within(manual).queryByLabelText(screenCopy.address.street)).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('lists each lot with its facts, its ruler, and a menu that moves and archives it', async () => {
  const { groupId, opportunityId, worker } = await workerGroupWithHouse();
  openApplication(`/groups/${groupId}`);
  const title = await screen.findByRole('link', { name: propertyKindLabel(PropertyKind.HOUSE) });
  expect(title).toHaveAttribute('href', `/opportunities/${opportunityId}`);
  expect(screen.getByRole('columnheader', { name: copy.lot.description })).toBeVisible();
  const row = roleAround(title, 'row');
  expect(row).toHaveTextContent(`${SAMPLE_CITY} · TO`);
  expect(row).toHaveTextContent('R$ 90.000,00');
  expect(row).toHaveTextContent(
    `${outcomeLabel(DecisionOutcome.OPEN)} · ${funnelColumnLabel(FunnelColumn.DISCOVERED)}`,
  );
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  const lotName = `${propertyKindLabel(PropertyKind.HOUSE)} · ${SAMPLE_STREET_ADDRESS}`;
  const menuName = lotActionsLabel(lotName);
  fireEvent.click(within(row).getByRole('button', { name: menuName }));
  fireEvent.click(await screen.findByRole('menuitem', { name: moveLotsTitle(1) }));
  await moveToAnalysis(lotName);
  await expect(
    screen.findByText(movedLotsText(FunnelColumn.IN_ANALYSIS, 1)),
  ).resolves.toBeVisible();
  const refreshed = await screen.findByRole('button', { name: menuName });
  fireEvent.click(refreshed);
  fireEvent.click(await screen.findByRole('menuitem', { name: archiveTitle(1) }));
  const confirm = await screen.findByRole('alertdialog', { name: archiveTitle(1) });
  expect(within(confirm).getByText(archiveText(1))).toBeVisible();
  expect(within(confirm).getByRole('listitem')).toHaveTextContent(lotName);
  fireEvent.click(within(confirm).getByRole('button', { name: copy.action.confirm }));
  await expect(screen.findByText(archivedDoneText(1))).resolves.toBeVisible();
  expect(worker.requests.filter((request) => request.startsWith('POST'))).toStrictEqual([
    `POST /api/groups/${groupId}/move`,
    `POST /api/groups/${groupId}/archive`,
  ]);
});

async function moveToAnalysis(lotName: string): Promise<void> {
  const moveDialog = await loadedDialog(
    await screen.findByRole('dialog', { name: moveLotsTitle(1) }),
  );
  expect(within(moveDialog).getByRole('listitem')).toHaveTextContent(lotName);
  const stage = within(moveDialog).getByLabelText(copy.funnel.stage);
  fireEvent.click(stage);
  await expect(
    screen.findByRole('option', { name: funnelColumnLabel(FunnelColumn.IN_ANALYSIS) }),
  ).resolves.toBeVisible();
  expect(
    screen.queryByRole('option', { name: funnelColumnLabel(FunnelColumn.DISCOVERED) }),
  ).toBeNull();
  fireEvent.keyDown(stage, { key: 'Escape' });
  await chooseOption(stage, funnelColumnLabel(FunnelColumn.IN_ANALYSIS));
  fireEvent.click(within(moveDialog).getByRole('button', { name: copy.action.save }));
}

test('pages through a long list as it scrolls', async () => {
  await openedLongList();
  expect(screen.queryByText(copy.lot.loadingMore)).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test(
  'keeps loading and tries the next page of lots again by itself after it fails',
  async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const groupId = await longListGroup();
    const workerFetch = fetch;
    const refused = vi.fn<() => Promise<Response>>(() => Promise.reject(new TypeError('Offline.')));
    answerCalls({ method: HttpMethod.GET, path: 'page=2' }, refused);
    vi.stubGlobal('IntersectionObserver', ReachedObserver);
    openApplication(`/groups/${groupId}`);
    await waitFor(
      () => {
        expect(refused).toHaveBeenCalledWith();
      },
      { timeout: NEXT_PAGE_TIMEOUT_IN_MILLISECONDS },
    );
    expect(screen.getByText(copy.lot.loadingMore)).toBeVisible();
    expect(screen.queryByRole('button', { name: copy.action.tryAgain })).toBeNull();
    vi.stubGlobal('fetch', workerFetch);
    await vi.advanceTimersByTimeAsync(RETRY_DELAY_IN_MILLISECONDS);
    await waitFor(
      () => {
        expect(lotRows()).toHaveLength(LONG_LIST_COUNT);
      },
      { timeout: NEXT_PAGE_TIMEOUT_IN_MILLISECONDS },
    );
  },
  RETRY_TEST_TIMEOUT_IN_MILLISECONDS,
);

test(
  'refuses a batch above the limit with a toast and sends nothing',
  async () => {
    await openedLongList();
    fireEvent.click(screen.getByRole('button', { name: copy.action.select }));
    fireEvent.click(await screen.findByRole('checkbox', { name: copy.lot.selectShown }));
    fireEvent.click(screen.getByRole('button', { name: archiveTitle(LONG_LIST_COUNT) }));
    await expect(screen.findByText(required(problemTexts.selection))).resolves.toBeVisible();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  },
  RETRY_TEST_TIMEOUT_IN_MILLISECONDS,
);

test('undoes an automatic move from the notifications', async () => {
  const { groupId, opportunityId, worker } = await workerGroupWithHouse();
  const client = apiClient(worker.ports);
  await client.post(`/api/opportunities/${opportunityId}/votes`, {
    choice: 'for',
    subject: 'triage',
  });
  await client.post(`/api/opportunities/${opportunityId}/documents`, {
    noticeLink: 'https://example.test/notice.pdf',
    propertyRecordLink: 'https://example.test/record.pdf',
  });
  await runDailyJob(worker.ports);
  openApplication(`/groups/${groupId}`);
  fireEvent.click(
    await screen.findByRole('button', { name: startingWith(`${copy.notification.title}, `) }),
  );
  const sheet = await loadedDialog(
    await screen.findByRole('dialog', { name: copy.notification.title }),
  );
  const undo = await within(sheet).findByRole('button', { name: copy.action.undo });
  const movedLabel = activityLabel(ActivityKind.CARD_MOVED);
  const movedItem = roleAround(undo, 'listitem');
  expect(within(movedItem).getByText(notificationTitle(null, movedLabel))).toBeVisible();
  fireEvent.click(undo);
  await waitFor(() => {
    expect(within(sheet).queryByRole('button', { name: copy.action.undo })).toBeNull();
  });
  const [opportunity] = await worker.ports.opportunities.forGroup(groupId);
  expect(opportunity?.isHeld).toBe(true);
});

test('shows the missing page for a group the person cannot see', async () => {
  serveLocalWorker();
  openApplication('/groups/someone-else');
  await expect(
    screen.findByRole('heading', { name: copy.app.missingPageTitle }),
  ).resolves.toBeVisible();
});

test('opens the lots of the first group from the start page', async () => {
  const { groupId } = await workerGroup();
  localStorage.setItem('onboarding', 'finished');
  openApplication('/');
  await expect(screen.findByText(copy.lot.empty)).resolves.toBeVisible();
  expect(location.pathname).toBe(`/groups/${groupId}`);
});

test('draws the mini ruler of a lot with a complete scenario', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}`);
  const apartmentName = startingWith(propertyKindLabel(PropertyKind.APARTMENT));
  await screen.findByRole('link', { name: apartmentName });
  const ruler = screen.getByTestId('segment-bar');
  const parts = [...ruler.children];
  expect(parts).toHaveLength(RULER_PART_COUNT);
  const ceilingPart = parts.at(CEILING_PART_INDEX);
  expect(ceilingPart).toHaveAttribute('data-tone', 'success');
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('shows on the imports page whether the CAIXA list could be downloaded', async () => {
  const { groupId, worker } = await workerGroup();
  await apiClient(worker.ports).post(`/api/groups/${groupId}/search`, { states: ['TO', 'PI'] });
  await runDailyJob({
    ...worker.ports,
    listProbe: {
      check: (state) => Promise.resolve({ httpStatus: 403, isAvailable: state === 'TO' }),
    },
  });
  openApplication(importPath(groupId));
  const panel = await screen.findByRole('region', { name: copy.import.listDownload });
  await waitFor(() => {
    expect(panel).toHaveTextContent(copy.import.listRefused);
  });
});

test('shows the CAIXA photo of a lot, hides it when it fails, and links the map', async () => {
  const { groupId } = await workerGroupWithLots([sampleLot({ photoLink: PHOTO_LINK })]);
  openApplication(`/groups/${groupId}`);
  const photo = await screen.findByAltText(
    startingWith(`${screenCopy.photo.caption} ${propertyKindLabel(PropertyKind.APARTMENT)}`),
  );
  expect(photo).toHaveAttribute('src', PHOTO_LINK);
  fireEvent.error(photo);
  expect(screen.queryByAltText(startingWith(screenCopy.photo.caption))).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: copy.view.cards }));
  const cardPhoto = await screen.findByAltText(
    startingWith(`${screenCopy.photo.caption} ${propertyKindLabel(PropertyKind.APARTMENT)}`),
  );
  expect(roleAround(cardPhoto, 'listitem')).toBeVisible();
  fireEvent.error(cardPhoto);
  expect(screen.queryByAltText(startingWith(screenCopy.photo.caption))).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: copy.view.table }));
  const apartmentName = startingWith(propertyKindLabel(PropertyKind.APARTMENT));
  fireEvent.click(screen.getByRole('link', { name: apartmentName }));
  const map = await screen.findByRole('link', { name: startingWith(SAMPLE_ADDRESS) });
  expect(map.getAttribute('href')).toContain(
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SAMPLE_ADDRESS)}`,
  );
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('hides the group target from a partner, who cannot change the assumptions', async () => {
  const worker = serveLocalWorker(undefined, 'partner@example.test');
  const groupPath = await newGroupPath(apiClient(worker.ports));
  await joinGroup(worker.ports, groupPath, 'partner@example.test');
  const groupId = groupPath.replace('/api/groups/', '');
  await newHouse(apiClient(worker.ports), groupPath);
  openApplication(`/groups/${groupId}`);
  await expect(
    screen.findByRole('heading', { level: 1, name: copy.lot.title }),
  ).resolves.toBeVisible();
  expect(screen.queryByRole('button', { name: copy.group.target })).toBeNull();
  openApplication(`/groups/${groupId}/funnel`);
  await expect(screen.findByText(copy.funnel.paused)).resolves.toBeVisible();
  expect(screen.queryByRole('button', { name: copy.group.target })).toBeNull();
});
