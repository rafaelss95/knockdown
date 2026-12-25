import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy, problemTexts } from '#source/client/copy';
import { formatCalendarDate, formatShortDate } from '#source/client/format';
import { stageLabel } from '#source/client/texts/group-labels';
import {
  checklistAnswerStatusLabel,
  debtKindLabel,
  debtLikelihoodLabel,
  debtPayerLabel,
  evidenceLabel,
  lotFieldLabel,
  recordFlagLabel,
  riskLevelLabel,
  saleObjectLabel,
  saleTypeLabel,
} from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  dayCountText,
  likelihoodReasonText,
  missingDataText,
  missingLinksText,
  momentText,
  recordAlertText,
} from '#source/client/texts/sentences';
import { DebtKind, DebtLikelihood, DebtPayer, LikelihoodReason } from '#source/domain/debt';
import { ChecklistAnswerStatus, SaleType } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import { LotField } from '#source/domain/lot';
import {
  RecordAlert,
  RecordFlag,
  RecordProblem,
  RiskLevel,
  SaleObject,
} from '#source/domain/record-reading';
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
import { openApplication } from '#tests/client/local-worker';
import { panelSection, savedChecklistNote } from '#tests/client/sections';
import { workerGroupWithHouse } from '#tests/client/worker-lots';
import { fakeCompany, fakeSource } from '#tests/support/fake';

const CHECKLIST_NOTE = 'Ver com o advogado';
const MISSING_DATA_COUNT = 7;
const MISSING_LINK_COUNT = 3;
const PENDING_ITEM_COUNT = 2;
const STAGE_DATE = '2027-01-10';
const STAGE_DAY_COUNT = 32;
const STAGE_PRICE_LABEL = moneyLabel(screenCopy.auction.stagePrice);
const STAGE_TIME = '10:00';
const VALUE_LABEL = moneyLabel(copy.common.value);
const READING_TITLE = screenCopy.reading.change;
const AUCTIONEER = fakeCompany();
const PRICE_SOURCE = fakeSource();

async function openNewLot(): Promise<void> {
  const { opportunityId } = await workerGroupWithHouse();
  await import('#source/client/features/lot/lot-screen');
  openApplication(`/opportunities/${opportunityId}`);
  await screen.findByRole('heading', { level: 1 });
}

async function openFact(label: string): Promise<HTMLElement> {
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
    problemTexts['value-kind'] ?? '',
  );
  typeInto(within(price).getByLabelText(VALUE_LABEL), '95000,00');
  expect(within(price).getByLabelText(VALUE_LABEL)).toHaveValue('95.000,00');
  await chooseOption(
    within(price).getByLabelText(screenCopy.review.evidence),
    screenCopy.onboarding.classConfirmed,
  );
  typeInto(within(price).getByLabelText(copy.lot.source), PRICE_SOURCE);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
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
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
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
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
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
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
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
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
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
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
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
    within(terms).getAllByLabelText(screenCopy.auction.stageTime).at(0) ?? terms,
    STAGE_TIME,
  );
  typeInto(within(terms).getAllByLabelText(STAGE_PRICE_LABEL).at(0) ?? terms, '1,2,3');
  expect(within(terms).getAllByLabelText(STAGE_PRICE_LABEL).at(0)).toHaveValue('1,23');
  typeInto(within(terms).getAllByLabelText(STAGE_PRICE_LABEL).at(0) ?? terms, '80.000,00');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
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
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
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
  const trigger = within(first ?? checklist).getByRole('button');
  fireEvent.click(trigger);
  const item = await shownDialog();
  await chooseOption(
    within(item).getByLabelText(copy.bid.progressStatus),
    checklistAnswerStatusLabel(ChecklistAnswerStatus.CONCERN),
  );
  await savedChecklistNote(item, CHECKLIST_NOTE);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('records a debt the buyer pays and removes it', async () => {
  await openNewLot();
  const dialog = await openDialog(panelSection(screenCopy.debt.title), screenCopy.debt.add);
  expect(within(dialog).queryByLabelText(screenCopy.debt.otherWhat)).toBeNull();
  await chooseOption(
    within(dialog).getByLabelText(screenCopy.debt.kind),
    debtKindLabel(DebtKind.OTHER),
  );
  typeInto(within(dialog).getByLabelText(screenCopy.debt.otherWhat), 'Taxa de lixo');
  typeInto(within(dialog).getByLabelText(screenCopy.debt.year), 'dois mil');
  expect(within(dialog).getByLabelText(screenCopy.debt.year)).toHaveValue('');
  typeInto(within(dialog).getByLabelText(screenCopy.debt.year), '20250');
  typeInto(within(dialog).getByLabelText(moneyLabel(screenCopy.debt.principal)), '1.000,00');
  typeInto(within(dialog).getByLabelText(copy.common.referenceDate), '2026-12-01');
  typeInto(
    within(dialog).getByLabelText(screenCopy.debt.link),
    'https://prefeitura.example.test/iptu',
  );
  await chooseOption(
    within(dialog).getByLabelText(startingWith(screenCopy.debt.payer)),
    debtPayerLabel(DebtPayer.BUYER),
  );
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await expect(within(dialog).findByRole('alert')).resolves.toHaveTextContent(
    problemTexts['debt-year'] ?? '',
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  typeInto(within(dialog).getByLabelText(screenCopy.debt.year), '2025');
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(panelSection(screenCopy.debt.title)).toHaveTextContent(
      `${screenCopy.debt.buyerTitle}: R$ 1.000,00`,
    );
  });
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: screenCopy.debt.add })).toBeNull();
  });
  expect(panelSection(screenCopy.debt.title)).toHaveTextContent(
    `${screenCopy.debt.likelihood}: ${debtLikelihoodLabel(DebtLikelihood.HIGH)}, ${likelihoodReasonText(LikelihoodReason.NOTICE_NAMES_BUYER)}.`,
  );
  fireEvent.click(
    within(panelSection(screenCopy.debt.title)).getByRole('button', { name: copy.action.remove }),
  );
  await waitFor(() => {
    expect(panelSection(screenCopy.debt.title)).toHaveTextContent(screenCopy.debt.empty);
  });
});

test('records a professional review of the assumptions it covers', async () => {
  await openNewLot();
  const reviews = await openDialog(panelSection(screenCopy.review.title), screenCopy.review.add);
  typeInto(within(reviews).getByLabelText(screenCopy.review.professionalName), 'Dra. Lima');
  typeInto(within(reviews).getByLabelText(screenCopy.reading.registrationNumber), 'OAB 123');
  typeInto(within(reviews).getByLabelText(screenCopy.review.reviewedOn), '2026-12-05');
  typeInto(within(reviews).getByLabelText(screenCopy.review.scope), 'Matrícula sem ônus');
  const [firstSubject] = within(reviews).getAllByRole('checkbox');
  fireEvent.click(firstSubject ?? reviews);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(reviews).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(panelSection(screenCopy.review.title)).toHaveTextContent('Dra. Lima (OAB 123)');
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('reads the record text, saves the reading, and lists its alerts', async () => {
  await openNewLot();
  const panel = panelSection(screenCopy.reading.recordTitle);
  expect(panel).toHaveTextContent(screenCopy.reading.recordClear);
  expect(panel).toHaveTextContent(
    `${screenCopy.reading.recordRisk}: ${riskLevelLabel(RiskLevel.LOW)}.`,
  );
  const reading = await openDialog(panel, READING_TITLE);
  typeInto(
    within(reading).getByLabelText(screenCopy.reading.recordText),
    'R.2 Hipoteca em favor do banco. Av.3 Penhora do imóvel. Av.4 Penhora do imóvel. Av.5 Cancelamento da penhora da Av.3. R.6 Usufruto vitalício. Imóvel foreiro à União.',
  );
  fireEvent.click(within(reading).getByRole('button', { name: screenCopy.reading.markFromText }));
  expect(
    within(reading).getByRole('checkbox', { name: recordFlagLabel(RecordFlag.MORTGAGE) }),
  ).toBeChecked();
  expect(
    within(reading).getByRole('checkbox', { name: recordFlagLabel(RecordFlag.USUFRUCT) }),
  ).toBeChecked();
  expect(
    within(reading).getByRole('checkbox', { name: recordFlagLabel(RecordFlag.ADVERSE_POSSESSION) }),
  ).not.toBeChecked();
  expect(
    within(reading).getByRole('checkbox', { name: recordFlagLabel(RecordFlag.FOREIRO) }),
  ).toBeChecked();
  await chooseOption(
    within(reading).getByLabelText(screenCopy.checklist.debtorNotified),
    screenCopy.decision.answerFor,
  );
  expect(within(reading).getByLabelText(screenCopy.reading.attachmentCount)).toHaveValue('1');
  await chooseOption(
    within(reading).getByLabelText(screenCopy.reading.saleObject),
    saleObjectLabel(SaleObject.IDEAL_FRACTION),
  );
  await chooseOption(
    within(reading).getByLabelText(screenCopy.checklist.mortgageCreditorNotified),
    screenCopy.decision.answerAgainst,
  );
  typeInto(within(reading).getByLabelText(copy.lot.source), 'Matrícula de 2026');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(reading).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(panelSection(screenCopy.reading.recordTitle)).toHaveTextContent(
      recordAlertText(RecordAlert.IDEAL_FRACTION),
    );
  });
  const saved = panelSection(screenCopy.reading.recordTitle);
  expect(saved).toHaveTextContent(recordAlertText(RecordAlert.MORTGAGE_UNNOTIFIED));
  expect(saved).toHaveTextContent(recordAlertText(RecordAlert.USUFRUCT));
  expect(saved.querySelector('[data-tone="danger"]')).not.toBeNull();
  expect(saved).toHaveTextContent(
    `${screenCopy.reading.recordRisk}: ${riskLevelLabel(RiskLevel.HIGH)}.`,
  );
  expect(saved).toHaveTextContent(recordAlertText(RecordAlert.FOREIRO));
  const again = await openDialog(saved, READING_TITLE);
  expect(within(again).getByLabelText(screenCopy.checklist.debtorNotified)).toHaveTextContent(
    screenCopy.decision.answerFor,
  );
  typeInto(within(again).getByLabelText(screenCopy.reading.attachmentCount), 'duas');
  expect(within(again).getByLabelText(screenCopy.reading.attachmentCount)).toHaveValue('');
  typeInto(
    within(again).getByLabelText(screenCopy.reading.attachmentCount),
    '99999999999999999999',
  );
  fireEvent.click(within(again).getByRole('button', { name: copy.action.save }));
  await expect(within(again).findByRole('alert')).resolves.toHaveTextContent(
    problemTexts[RecordProblem.ATTACHMENT_COUNT] ?? '',
  );
});

test('sums up the property and sends each pending item to the check tab', async () => {
  const scroll = vi.fn<() => void>();
  Element.prototype.scrollIntoView = scroll;
  await openNewLot();
  const summary = panelSection(copy.lot.summary);
  expect(
    within(summary).getByText(screenCopy.auction.minimumBid).closest('dt')?.nextElementSibling,
  ).toHaveTextContent('R$ 90.000,00');
  expect(
    within(summary).getByText(screenCopy.filter.bedrooms).closest('dt')?.nextElementSibling,
  ).toHaveTextContent(copy.common.emptyCell);
  expect(
    within(summary).getByText(lotFieldLabel(LotField.ELEVATOR)).closest('dt')?.nextElementSibling,
  ).toHaveTextContent(copy.common.emptyCell);
  const pending = panelSection(screenCopy.task.pendingTitle);
  expect(pending).toHaveTextContent(missingLinksText(MISSING_LINK_COUNT));
  expect(screen.queryByRole('heading', { level: 2, name: copy.common.documents })).toBeNull();
  fireEvent.click(
    within(pending).getByRole('button', {
      name: startingWith(missingLinksText(MISSING_LINK_COUNT)),
    }),
  );
  await expect(
    screen.findByRole('heading', { level: 2, name: copy.common.documents }),
  ).resolves.toBeVisible();
  expect(screen.getByRole('tab', { name: copy.lot.tabCheck })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  fireEvent.click(screen.getByRole('tab', { name: copy.lot.tabDecide }));
  fireEvent.click(
    within(panelSection(screenCopy.task.pendingTitle)).getByRole('button', {
      name: startingWith(missingDataText(MISSING_DATA_COUNT)),
    }),
  );
  await expect(
    screen.findByRole('heading', { level: 2, name: copy.lot.facts }),
  ).resolves.toBeVisible();
  await waitFor(() => {
    expect(scroll).toHaveBeenCalledTimes(PENDING_ITEM_COUNT);
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('goes to the facts of the check tab only once the tab shows them', async () => {
  const scroll = vi.fn<() => void>();
  Element.prototype.scrollIntoView = scroll;
  await openNewLot();
  vi.stubGlobal('requestAnimationFrame', (draw: FrameRequestCallback) => {
    draw(0);
    return 0;
  });
  fireEvent.click(
    within(panelSection(screenCopy.task.pendingTitle)).getByRole('button', {
      name: startingWith(missingDataText(MISSING_DATA_COUNT)),
    }),
  );
  const facts = await screen.findByRole('heading', { level: 2, name: copy.lot.facts });
  expect(scroll.mock.contexts).toEqual([facts]);
});
