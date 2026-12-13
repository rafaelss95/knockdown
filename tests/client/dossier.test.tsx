import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy, problemTexts } from '#source/client/copy';
import { groupProblemLabel, shareModeLabel } from '#source/client/texts/group-labels';
import { costKindLabel, propertyKindLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { CostLineKind } from '#source/domain/cost-line';
import { GroupProblem, ShareMode } from '#source/domain/group';
import { PropertyKind } from '#source/domain/lot';
import { markupProblems } from '#tests/client/clean-markup';
import { chooseOption, loadedDialog, moneyLabel } from '#tests/client/controls';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { panelSection, savedChecklistNote } from '#tests/client/sections';
import { referenceDeal } from '#tests/support/deal-setup';
import { sampleAddress } from '#tests/support/ports';

const CHECKLIST_NOTE = 'Tudo certo';
const FIRST_EMAIL = 'first@example.test';
const MEMBER_ROW_COUNT = 5;
const NEW_MEMBER_NUMBER = 4;

function contributionLabel(memberNumber: number): string {
  return moneyLabel(
    `${screenCopy.member.title} ${String(memberNumber)} · ${screenCopy.deal.maximumContribution}`,
  );
}

async function openReference(path: string): Promise<string> {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/opportunities/${opportunity.id}/${path}`);
  await screen.findByRole('heading', { level: 1 });
  return opportunity.groupId;
}

test('prints the dossier of a lot with every number and its evidence', async () => {
  const groupId = await openReference('dossier');
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    `${screenCopy.dossier.title} · ${propertyKindLabel(PropertyKind.APARTMENT)} · ${sampleAddress}`,
  );
  expect(document.body).toHaveTextContent(`${screenCopy.dossier.generatedBy} first`);
  expect(document.body).toHaveTextContent('R$ 101.425,89');
  expect(panelSection(screenCopy.cost.sheet)).toHaveTextContent(
    costKindLabel(CostLineKind.AGGREGATE),
  );
  expect(panelSection(copy.lot.facts)).toHaveTextContent(screenCopy.filter.price);
  expect(panelSection(screenCopy.debt.title)).toHaveTextContent(screenCopy.debt.empty);
  expect(panelSection(copy.common.history)).toHaveTextContent('list.csv');
  await waitFor(() => {
    expect(within(appBar()).getByRole('link', { name: copy.lot.title })).toHaveAttribute(
      'href',
      `/groups/${groupId}`,
    );
  });
  const checklist = panelSection(screenCopy.checklist.title);
  const [first] = within(checklist).getAllByRole('listitem');
  fireEvent.click(within(first ?? checklist).getByRole('button'));
  const item = await loadedDialog(await screen.findByRole('dialog'));
  await savedChecklistNote(item, CHECKLIST_NOTE);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('exports the dossier with the sections the person chose', async () => {
  await openReference('dossier');
  const print = vi.spyOn(window, 'print').mockReturnValue();
  fireEvent.click(screen.getByRole('button', { name: screenCopy.dossier.export }));
  const dialog = await loadedDialog(
    await screen.findByRole('dialog', { name: screenCopy.dossier.export }),
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(
    within(dialog).getByRole('checkbox', { name: screenCopy.dossier.includeHistory }),
  );
  fireEvent.click(within(dialog).getByRole('button', { name: screenCopy.dossier.generatePdf }));
  await waitFor(() => {
    expect(print).toHaveBeenCalledWith();
  });
  expect(panelSection(copy.common.history).closest('[data-print]')).toHaveAttribute(
    'data-print',
    'hidden',
  );
  expect(panelSection(screenCopy.cost.sheet).closest('[data-print]')).toBeNull();
});

test('simulates another group without changing the deal', async () => {
  await openReference('group-simulation');
  expect(screen.getByLabelText(contributionLabel(1))).toHaveValue('40.000,00');
  fireEvent.input(screen.getByLabelText(contributionLabel(NEW_MEMBER_NUMBER)), {
    target: { value: 'muito' },
  });
  expect(screen.getByLabelText(contributionLabel(NEW_MEMBER_NUMBER))).toHaveValue('');
  fireEvent.input(screen.getByLabelText(contributionLabel(NEW_MEMBER_NUMBER)), {
    target: { value: '1,2,3' },
  });
  expect(screen.getByLabelText(contributionLabel(NEW_MEMBER_NUMBER))).toHaveValue('1,23');
  fireEvent.input(screen.getByLabelText(contributionLabel(NEW_MEMBER_NUMBER)), {
    target: { value: ',' },
  });
  fireEvent.click(screen.getByRole('button', { name: screenCopy.scenario.runSimulation }));
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    problemTexts.contributions ?? '',
  );
  fireEvent.input(screen.getByLabelText(contributionLabel(NEW_MEMBER_NUMBER)), {
    target: { value: '35.000,00' },
  });
  fireEvent.click(screen.getByRole('button', { name: screenCopy.scenario.runSimulation }));
  const result = await screen.findByRole('heading', { name: screenCopy.scenario.simulationResult });
  const panel = result.closest('section') ?? document.body;
  expect(within(panel).getAllByRole('row')).toHaveLength(MEMBER_ROW_COUNT);
  expect(panel).toHaveTextContent(screenCopy.verdict.pocketBidLimit);
  await chooseOption(
    screen.getByLabelText(screenCopy.deal.shareMode),
    shareModeLabel(ShareMode.TYPED),
  );
  fireEvent.click(screen.getByRole('button', { name: screenCopy.scenario.runSimulation }));
  await waitFor(() => {
    expect(
      screen
        .getByRole('heading', { name: screenCopy.scenario.simulationResult })
        .closest('section'),
    ).toHaveTextContent(groupProblemLabel(GroupProblem.TYPED_SHARES_TOTAL));
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
