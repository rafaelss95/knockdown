import { fireEvent, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { screenCopy } from '#source/client/texts/screen-copy';
import { openPhotosText, photoCaptionText } from '#source/client/texts/sentences';
import { LotSource } from '#source/domain/lot';
import { loadedDialog, withAnyShortDate } from '#tests/client/controls';
import { openApplication } from '#tests/client/local-worker';
import { workerGroupWithHouse, workerGroupWithLots } from '#tests/client/worker-lots';
import { sampleLot } from '#tests/support/ports';
import { required } from '#tests/support/required';

const PHOTO_LINK = 'https://venda-imoveis.caixa.gov.br/fotos/F100000000000121.jpg';

test('shows the CAIXA photo of a lot with its origin and opens it larger', async () => {
  const { groupId, worker } = await workerGroupWithLots([sampleLot({ photoLink: PHOTO_LINK })]);
  const [imported] = await worker.ports.opportunities.forGroup(groupId);
  openApplication(`/opportunities/${required(imported?.id)}`);
  const open = await screen.findByRole('button', { name: openPhotosText(1) });
  expect(screen.getByText('1 / 1')).toBeVisible();
  fireEvent.click(open);
  const viewer = await loadedDialog(
    await screen.findByRole('dialog', { name: screenCopy.photo.title }),
  );
  expect(
    within(viewer).getByText(withAnyShortDate((date) => photoCaptionText(LotSource.CAIXA, date))),
  ).toBeVisible();
  expect(within(viewer).getByRole('img')).toHaveAttribute('src', PHOTO_LINK);
});

test('leaves the photos out of a lot without a photo', async () => {
  const { opportunityId } = await workerGroupWithHouse();
  openApplication(`/opportunities/${opportunityId}`);
  await screen.findByRole('heading', { level: 1 });
  expect(screen.queryByRole('button', { name: openPhotosText(1) })).toBeNull();
});
