import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { formatCalendarDate, formatShortDate } from '#source/client/format';
import { stageLabel } from '#source/client/texts/group-labels';
import {
  checklistAnswerStatusLabel,
  evidenceLabel,
  lotFieldLabel,
  saleTypeLabel,
} from '#source/client/texts/lot-labels';
import { problemTexts } from '#source/client/texts/problem-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  dayCountText,
  missingDataText,
  missingLinksText,
  momentText,
} from '#source/client/texts/sentences';
import { ChecklistAnswerStatus, SaleType } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import { LotField } from '#source/domain/lot';
import { markupProblems } from '#tests/client/clean-markup';
import {
  chooseOption,
  dialogClosed,
  moneyLabel,
  openDialog,
  shownDialog,
  startingWith,
  typeInto,
} from '#tests/client/controls';
import { openNewLot } from '#tests/client/new-lot-page';
import { roleAround } from '#tests/client/parts';
import { panelSection, savedChecklistNote } from '#tests/client/sections';
import { fakeCompany, fakeSource } from '#tests/support/fake';
import { required } from '#tests/support/required';

const CHECKLIST_NOTE = 'Ver com o advogado';
const MISSING_DATA_COUNT = 7;
const MISSING_LINK_COUNT = 3;
const PENDING_ITEM_COUNT = 2;
const STAGE_DATE = '2027-01-10';
const STAGE_DAY_COUNT = 32;
const STAGE_PRICE_LABEL = moneyLabel(screenCopy.auction.stagePrice);
const STAGE_TIME = '10:00';
const VALUE_LABEL = moneyLabel(copy.common.value);
const AUCTIONEER = fakeCompany();
const PRICE_SOURCE = fakeSource();

function openFact(label: string): Promise<HTMLElement> {
  fireEvent.click(factRow(label));
  return screen.findByRole('dialog', { name: label });
}

async function saveFact(form: HTMLElement): Promise<void> {
  fireEvent.click(within(form).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
}

function factRow(label: string): HTMLElement {
  return within(panelSection(copy.lot.facts)).getByRole('button', { name: startingWith(label) });
}

test('records a value of the lot with its evidence and keeps its history', async () => {
  await openNewLot();
  const price = await openFact(screenCopy.filter.price);
  typeInto(within(price).getByLabelText(VALUE_LABEL), 'abc');
  expect(within(price).getByLabelText(VALUE_LABEL)).toHaveValue('');
  typeInto(within(price).getByLabelText(VALUE_LABEL), '1,2,3');
  expect(within(price).getByLabelText(VALUE_LABEL)).toHaveValue('1,23');
  typeInto(within(price).getByLabelText(VALUE_LABEL), ',');
  fireEvent.click(within(price).getByRole('button', { name: copy.action.save }));
  await expect(within(price).findByRole('alert')).resolves.toHaveTextContent(
    required(problemTexts['value-kind']),
  );
  typeInto(within(price).getByLabelText(VALUE_LABEL), '95000,00');
  expect(within(price).getByLabelText(VALUE_LABEL)).toHaveValue('95.000,00');
  await chooseOption(
    within(price).getByLabelText(screenCopy.review.evidence),
    screenCopy.onboarding.classConfirmed,
  );
  typeInto(within(price).getByLabelText(copy.lot.source), PRICE_SOURCE);
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  await saveFact(price);
  await waitFor(() => {
    expect(factRow(lotFieldLabel(LotField.PRICE))).toHaveTextContent('R$ 95.000,00');
  });
  expect(factRow(lotFieldLabel(LotField.PRICE))).toHaveTextContent(
    `${evidenceLabel(EvidenceClass.CONFIRMED)} · ${PRICE_SOURCE}`,
  );
  const history = await openFact(screenCopy.filter.price);
  expect(history).toHaveTextContent(copy.common.fieldHistory);
  expect(history).toHaveTextContent(`R$ 90.000,00 · ${evidenceLabel(EvidenceClass.REPORTED)}`);
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('records whether the building of a lot has an elevator', async () => {
  await openNewLot();
  const elevator = await openFact(lotFieldLabel(LotField.ELEVATOR));
  await chooseOption(
    within(elevator).getByLabelText(copy.common.value),
    screenCopy.decision.answerFor,
  );
  await chooseOption(
    within(elevator).getByLabelText(screenCopy.review.evidence),
    screenCopy.onboarding.classConfirmed,
  );
  typeInto(within(elevator).getByLabelText(copy.lot.source), fakeSource());
  await saveFact(elevator);
  await waitFor(() => {
    expect(factRow(lotFieldLabel(LotField.ELEVATOR))).toHaveTextContent(
      screenCopy.decision.answerFor,
    );
  });
  const elevatorAbsent = await openFact(lotFieldLabel(LotField.ELEVATOR));
  await chooseOption(
    within(elevatorAbsent).getByLabelText(copy.common.value),
    screenCopy.decision.answerAgainst,
  );
  typeInto(within(elevatorAbsent).getByLabelText(copy.lot.source), fakeSource());
  await saveFact(elevatorAbsent);
  await waitFor(() => {
    expect(factRow(lotFieldLabel(LotField.ELEVATOR))).toHaveTextContent(
      screenCopy.decision.answerAgainst,
    );
  });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('records the sale type of a lot', async () => {
  await openNewLot();
  const saleType = await openFact(screenCopy.saleTerms.type);
  await chooseOption(
    within(saleType).getByLabelText(copy.common.value),
    saleTypeLabel(SaleType.DIRECT_SALE),
  );
  await chooseOption(
    within(saleType).getByLabelText(screenCopy.review.evidence),
    screenCopy.onboarding.classConfirmed,
  );
  typeInto(within(saleType).getByLabelText(copy.lot.source), fakeSource());
  await saveFact(saleType);
  await waitFor(() => {
    expect(factRow(lotFieldLabel(LotField.SALE_TYPE))).toHaveTextContent(
      saleTypeLabel(SaleType.DIRECT_SALE),
    );
  });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('records the floor of a lot', async () => {
  await openNewLot();
  const floor = await openFact(screenCopy.property.floor);
  typeInto(within(floor).getByLabelText(copy.common.value), '0');
  await chooseOption(
    within(floor).getByLabelText(screenCopy.review.evidence),
    screenCopy.onboarding.classConfirmed,
  );
  typeInto(within(floor).getByLabelText(copy.lot.source), fakeSource());
  await saveFact(floor);
  await waitFor(() => {
    expect(factRow(lotFieldLabel(LotField.FLOOR))).toHaveTextContent(
      screenCopy.property.groundFloor,
    );
  });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('records the bathrooms of a lot', async () => {
  await openNewLot();
  const bathrooms = await openFact(screenCopy.filter.bathrooms);
  typeInto(within(bathrooms).getByLabelText(copy.common.value), '2,5');
  expect(within(bathrooms).getByLabelText(copy.common.value)).toHaveValue('25');
  typeInto(within(bathrooms).getByLabelText(copy.common.value), '2');
  await chooseOption(
    within(bathrooms).getByLabelText(screenCopy.review.evidence),
    screenCopy.onboarding.classConfirmed,
  );
  typeInto(within(bathrooms).getByLabelText(copy.lot.source), fakeSource());
  await saveFact(bathrooms);
  await waitFor(() => {
    expect(factRow(lotFieldLabel(LotField.BATHROOMS))).toHaveTextContent('2');
  });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('saves the sale terms and lists their versions', async () => {
  await openNewLot();
  expect(screen.getByText(screenCopy.auction.datesPending)).toBeVisible();
  const terms = await openDialog(
    panelSection(screenCopy.saleTerms.title),
    screenCopy.saleTerms.change,
  );
  typeInto(within(terms).getByLabelText(screenCopy.auction.auctioneer), AUCTIONEER);
  typeInto(within(terms).getByLabelText(`${screenCopy.auction.stageDate} 1`), STAGE_DATE);
  typeInto(
    required(within(terms).getAllByLabelText(screenCopy.auction.stageTime).at(0)),
    STAGE_TIME,
  );
  typeInto(required(within(terms).getAllByLabelText(STAGE_PRICE_LABEL).at(0)), '1,2,3');
  expect(within(terms).getAllByLabelText(STAGE_PRICE_LABEL).at(0)).toHaveValue('1,23');
  typeInto(required(within(terms).getAllByLabelText(STAGE_PRICE_LABEL).at(0)), '80.000,00');
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.click(within(terms).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  await waitFor(() => {
    expect(panelSection(screenCopy.saleTerms.title)).toHaveTextContent(
      screenCopy.saleTerms.history,
    );
  });
  expect(panelSection(screenCopy.saleTerms.title)).toHaveTextContent(AUCTIONEER);
  expect(
    screen.getByText(
      `${stageLabel(1)} · ${formatShortDate(STAGE_DATE)} · ${dayCountText(STAGE_DAY_COUNT)}`,
    ),
  ).toHaveAttribute('data-tone', 'warning');
  expect(panelSection(screenCopy.saleTerms.title)).toHaveTextContent('R$ 80.000,00');
  expect(panelSection(screenCopy.saleTerms.title)).toHaveTextContent(
    momentText(formatCalendarDate(STAGE_DATE), STAGE_TIME),
  );
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('saves the links of the documents and answers the checklist', async () => {
  await openNewLot();
  const documents = await openDialog(
    panelSection(copy.common.documents),
    startingWith(screenCopy.reading.noticeLink),
    copy.lot.editLinks,
  );
  typeInto(
    within(documents).getByLabelText(screenCopy.reading.noticeLink),
    'https://example.test/edital.pdf',
  );
  fireEvent.click(within(documents).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(
      within(panelSection(copy.common.documents)).getByRole('link', {
        name: screenCopy.reading.noticeLink,
      }),
    ).toHaveAttribute('href', 'https://example.test/edital.pdf');
  });
  const checklist = panelSection(screenCopy.checklist.title);
  const [first] = within(checklist).getAllByRole('listitem');
  const trigger = within(required(first)).getByRole('button');
  fireEvent.click(trigger);
  const item = await shownDialog();
  await chooseOption(
    within(item).getByLabelText(copy.bid.progressStatus),
    checklistAnswerStatusLabel(ChecklistAnswerStatus.CONCERN),
  );
  await savedChecklistNote(item, CHECKLIST_NOTE);
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('sums up the property and sends each pending item to the check tab', async () => {
  const scroll = vi.fn<() => void>();
  Element.prototype.scrollIntoView = scroll;
  await openNewLot();
  const summary = panelSection(copy.lot.summary);
  const elevator = within(summary).getByText(lotFieldLabel(LotField.ELEVATOR));
  expect(
    roleAround(within(summary).getByText(screenCopy.auction.minimumBid), 'term').nextElementSibling,
  ).toHaveTextContent('R$ 90.000,00');
  expect(
    roleAround(within(summary).getByText(screenCopy.filter.bedrooms), 'term').nextElementSibling,
  ).toHaveTextContent(copy.common.emptyCell);
  expect(roleAround(elevator, 'term').nextElementSibling).toHaveTextContent(copy.common.emptyCell);
  const pending = panelSection(screenCopy.task.pendingTitle);
  const missingLinks = missingLinksText(MISSING_LINK_COUNT);
  expect(pending).toHaveTextContent(missingLinks);
  expect(screen.queryByRole('heading', { level: 2, name: copy.common.documents })).toBeNull();
  fireEvent.click(within(pending).getByRole('button', { name: startingWith(missingLinks) }));
  await expect(
    screen.findByRole('heading', { level: 2, name: copy.common.documents }),
  ).resolves.toBeVisible();
  expect(screen.getByRole('tab', { name: copy.lot.tabCheck })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  fireEvent.click(screen.getByRole('tab', { name: copy.lot.tabDecide }));
  const missingData = missingDataText(MISSING_DATA_COUNT);
  fireEvent.click(
    within(panelSection(screenCopy.task.pendingTitle)).getByRole('button', {
      name: startingWith(missingData),
    }),
  );
  await expect(
    screen.findByRole('heading', { level: 2, name: copy.lot.facts }),
  ).resolves.toBeVisible();
  await waitFor(() => {
    expect(scroll).toHaveBeenCalledTimes(PENDING_ITEM_COUNT);
  });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('goes to the facts of the check tab only once the tab shows them', async () => {
  const scroll = vi.fn<() => void>();
  Element.prototype.scrollIntoView = scroll;
  await openNewLot();
  vi.stubGlobal('requestAnimationFrame', (draw: FrameRequestCallback) => {
    draw(0);
    return 0;
  });
  const missingData = missingDataText(MISSING_DATA_COUNT);
  fireEvent.click(
    within(panelSection(screenCopy.task.pendingTitle)).getByRole('button', {
      name: startingWith(missingData),
    }),
  );
  const facts = await screen.findByRole('heading', { level: 2, name: copy.lot.facts });
  expect(scroll.mock.contexts).toStrictEqual([facts]);
});
