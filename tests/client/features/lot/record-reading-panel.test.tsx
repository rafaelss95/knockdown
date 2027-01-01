import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import {
  debtKindLabel,
  debtLikelihoodLabel,
  debtPayerLabel,
  riskLevelLabel,
} from '#source/client/texts/lot-labels';
import { problemTexts } from '#source/client/texts/problem-texts';
import {
  recordAlertText,
  recordFlagLabel,
  saleObjectLabel,
} from '#source/client/texts/record-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import { likelihoodReasonText } from '#source/client/texts/sentences';
import { DebtKind, DebtLikelihood, DebtPayer, LikelihoodReason } from '#source/domain/debt';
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
  moneyLabel,
  openDialog,
  startingWith,
  typeInto,
} from '#tests/client/controls';
import { openNewLot } from '#tests/client/new-lot-page';
import { partsIn } from '#tests/client/parts';
import { panelSection } from '#tests/client/sections';
import { required } from '#tests/support/required';

const READING_TITLE = screenCopy.reading.change;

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
    required(problemTexts['debt-year']),
  );
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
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
  fireEvent.click(required(firstSubject));
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.click(within(reviews).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(panelSection(screenCopy.review.title)).toHaveTextContent('Dra. Lima (OAB 123)');
  });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

function flagBox(reading: HTMLElement, flag: RecordFlag): HTMLElement {
  return within(reading).getByRole('checkbox', { name: recordFlagLabel(flag) });
}

function markFromText(reading: HTMLElement): void {
  typeInto(
    within(reading).getByLabelText(screenCopy.reading.recordText),
    'R.2 Hipoteca em favor do banco. Av.3 Penhora do imóvel. Av.4 Penhora do imóvel. Av.5 Cancelamento da penhora da Av.3. R.6 Usufruto vitalício. Imóvel foreiro à União.',
  );
  fireEvent.click(within(reading).getByRole('button', { name: screenCopy.reading.markFromText }));
  expect(flagBox(reading, RecordFlag.MORTGAGE)).toBeChecked();
  expect(flagBox(reading, RecordFlag.USUFRUCT)).toBeChecked();
  expect(flagBox(reading, RecordFlag.ADVERSE_POSSESSION)).not.toBeChecked();
  expect(flagBox(reading, RecordFlag.FOREIRO)).toBeChecked();
}

test('reads the record text, saves the reading, and lists its alerts', async () => {
  await openNewLot();
  const panel = panelSection(screenCopy.reading.recordTitle);
  expect(panel).toHaveTextContent(screenCopy.reading.recordClear);
  expect(panel).toHaveTextContent(
    `${screenCopy.reading.recordRisk}: ${riskLevelLabel(RiskLevel.LOW)}.`,
  );
  const reading = await openDialog(panel, READING_TITLE);
  markFromText(reading);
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
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.click(within(reading).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(panelSection(screenCopy.reading.recordTitle)).toHaveTextContent(
      recordAlertText(RecordAlert.IDEAL_FRACTION),
    );
  });
  const saved = panelSection(screenCopy.reading.recordTitle);
  expect(saved).toHaveTextContent(recordAlertText(RecordAlert.MORTGAGE_UNNOTIFIED));
  expect(saved).toHaveTextContent(recordAlertText(RecordAlert.USUFRUCT));
  expect(partsIn(saved, 'surface').map(({ dataset }) => dataset.tone)).toContain('danger');
  expect(saved).toHaveTextContent(
    `${screenCopy.reading.recordRisk}: ${riskLevelLabel(RiskLevel.HIGH)}.`,
  );
  expect(saved).toHaveTextContent(recordAlertText(RecordAlert.FOREIRO));
  const again = await openDialog(saved, READING_TITLE);
  expect(within(again).getByLabelText(screenCopy.checklist.debtorNotified)).toHaveTextContent(
    screenCopy.decision.answerFor,
  );
  await refusedAttachmentCount(again);
});

async function refusedAttachmentCount(reading: HTMLElement): Promise<void> {
  typeInto(within(reading).getByLabelText(screenCopy.reading.attachmentCount), 'duas');
  expect(within(reading).getByLabelText(screenCopy.reading.attachmentCount)).toHaveValue('');
  typeInto(
    within(reading).getByLabelText(screenCopy.reading.attachmentCount),
    '99999999999999999999',
  );
  fireEvent.click(within(reading).getByRole('button', { name: copy.action.save }));
  await expect(within(reading).findByRole('alert')).resolves.toHaveTextContent(
    required(problemTexts[RecordProblem.ATTACHMENT_COUNT]),
  );
}
