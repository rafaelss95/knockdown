import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { formatMoney } from '#source/client/format';
import { comparableReachLabel } from '#source/client/texts/lot-labels';
import { problemTexts } from '#source/client/texts/problem-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import { comparableSummaryText } from '#source/client/texts/sentences';
import { ComparableReach } from '#source/domain/comparable';
import { markupProblems } from '#tests/client/clean-markup';
import { asShown, chooseOption, openDialog, typeInto } from '#tests/client/controls';
import { openApplication } from '#tests/client/local-worker';
import { workerGroupWithLots } from '#tests/client/worker-lots';
import { sampleLot } from '#tests/support/ports';
import { required } from '#tests/support/required';

const LOT_AREA_IN_SQUARE_DECIMETERS = 5000;
const SQUARE_METER_PRICE_IN_CENTS = 500_000;
const SQUARE_METER_PRICE = formatMoney(SQUARE_METER_PRICE_IN_CENTS);
const SUGGESTED_SALE_IN_CENTS = 22_500_000;

test('records a listing, suggests a sale price, and uses it', async () => {
  const { groupId, worker } = await workerGroupWithLots([
    sampleLot({ privateAreaInSquareDecimeters: LOT_AREA_IN_SQUARE_DECIMETERS }),
  ]);
  const [opportunity] = await worker.ports.opportunities.forGroup(groupId);
  openApplication(`/opportunities/${required(opportunity?.id)}`);
  fireEvent.click(await screen.findByRole('tab', { name: copy.lot.tabCheck }));
  const heading = await screen.findByRole('heading', {
    level: 2,
    name: screenCopy.comparable.title,
  });
  const panel = required(heading.closest('section'));
  expect(panel).toHaveTextContent(screenCopy.comparable.empty);
  await recordListing(panel);
  await waitFor(() => {
    expect(panel).toHaveTextContent(
      asShown(comparableSummaryText(1, SQUARE_METER_PRICE, SQUARE_METER_PRICE, SQUARE_METER_PRICE)),
    );
  });
  expect(panel).toHaveTextContent(comparableReachLabel(ComparableReach.STREET));
  expect(panel).toHaveTextContent(screenCopy.comparable.weak);
  expect(panel).toHaveTextContent(
    asShown(`${screenCopy.scenario.suggestedSale}: ${formatMoney(SUGGESTED_SALE_IN_CENTS)}`),
  );
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.click(within(panel).getByRole('button', { name: screenCopy.comparable.adoptPrice }));
  await waitFor(() => {
    expect(worker.requests).toContain(
      `POST /api/opportunities/${required(opportunity?.id)}/comparables/sale-price`,
    );
  });
  fireEvent.click(within(panel).getByRole('button', { name: copy.action.remove }));
  await expect(within(panel).findByText(screenCopy.comparable.empty)).resolves.toBeVisible();
  await refusedWithoutPrice(panel);
});

async function refusedWithoutPrice(panel: HTMLElement): Promise<void> {
  const again = await openDialog(panel, screenCopy.comparable.add);
  expect(within(again).getByLabelText(screenCopy.comparable.observedOn)).not.toHaveValue('');
  typeInto(within(again).getByLabelText(screenCopy.comparable.price), '0');
  typeInto(
    within(again).getByLabelText(screenCopy.comparable.link),
    'https://www.olx.com.br/anuncio/2',
  );
  typeInto(within(again).getByLabelText(screenCopy.comparable.area), '60');
  fireEvent.click(within(again).getByRole('button', { name: copy.action.save }));
  await expect(within(again).findByRole('alert')).resolves.toHaveTextContent(
    required(problemTexts['comparable-price']),
  );
}

async function recordListing(panel: HTMLElement): Promise<void> {
  const dialog = await openDialog(panel, screenCopy.comparable.add);
  typeInto(
    within(dialog).getByLabelText(screenCopy.comparable.link),
    'https://www.olx.com.br/anuncio/1',
  );
  typeInto(within(dialog).getByLabelText(screenCopy.comparable.price), '300.000,00');
  typeInto(within(dialog).getByLabelText(screenCopy.comparable.area), '60');
  await chooseOption(
    within(dialog).getByLabelText(screenCopy.comparable.reach),
    comparableReachLabel(ComparableReach.STREET),
  );
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
}
