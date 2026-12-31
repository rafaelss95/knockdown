import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { groupProblemLabel, shareModeLabel } from '#source/client/texts/group-labels';
import { costKindLabel, propertyKindLabel } from '#source/client/texts/lot-labels';
import { problemTexts } from '#source/client/texts/problem-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import { CostLineKind } from '#source/domain/cost-line';
import { GroupProblem, ShareMode } from '#source/domain/group';
import { PropertyKind } from '#source/domain/lot';
import { markupProblems } from '#tests/client/clean-markup';
import {
  chooseOption,
  loadedDialog,
  moneyLabel,
  openDialog,
  typeInto,
} from '#tests/client/controls';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { roleAround } from '#tests/client/parts';
import { panelSection, savedChecklistNote } from '#tests/client/sections';
import { FIRST_EMAIL, referenceDeal } from '#tests/support/deal-setup';
import { SAMPLE_ADDRESS } from '#tests/support/ports';
import { required } from '#tests/support/required';

const CHECKLIST_NOTE = 'Tudo certo';
const MEMBER_ROW_COUNT = 5;
const NEW_MEMBER_NUMBER = 4;

function contributionField(memberNumber: number): HTMLElement {
  const member = screen.getByRole('group', {
    name: `${screenCopy.member.title} ${String(memberNumber)}`,
  });
  return within(member).getByLabelText(moneyLabel(screenCopy.deal.maximumContribution));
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
    `${screenCopy.dossier.title} · ${propertyKindLabel(PropertyKind.APARTMENT)} · ${SAMPLE_ADDRESS}`,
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
  fireEvent.click(within(required(first)).getByRole('button'));
  const item = await loadedDialog(await screen.findByRole('dialog'));
  await savedChecklistNote(item, CHECKLIST_NOTE);
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('exports the dossier with the sections the person chose', async () => {
  await openReference('dossier');
  const print = vi.spyOn(globalThis, 'print').mockReturnValue();
  const dialog = await openDialog(document.body, screenCopy.dossier.export);
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.click(
    within(dialog).getByRole('checkbox', { name: screenCopy.dossier.includeHistory }),
  );
  fireEvent.click(within(dialog).getByRole('button', { name: screenCopy.dossier.generatePdf }));
  await waitFor(() => {
    expect(print).toHaveBeenCalledWith();
  });
  expect(isPrinted(panelSection(copy.common.history))).toBe(false);
  expect(isPrinted(panelSection(screenCopy.cost.sheet))).toBe(true);
});

function isPrinted(section: HTMLElement): boolean {
  return screen
    .getAllByTestId('stack')
    .every((stack) => stack.dataset.print !== 'hidden' || !stack.contains(section));
}

test('simulates another group without changing the deal', async () => {
  await openReference('group-simulation');
  expect(contributionField(1)).toHaveValue('40.000,00');
  typeInto(contributionField(NEW_MEMBER_NUMBER), 'muito');
  expect(contributionField(NEW_MEMBER_NUMBER)).toHaveValue('');
  typeInto(contributionField(NEW_MEMBER_NUMBER), '1,2,3');
  expect(contributionField(NEW_MEMBER_NUMBER)).toHaveValue('1,23');
  typeInto(contributionField(NEW_MEMBER_NUMBER), ',');
  fireEvent.click(screen.getByRole('button', { name: screenCopy.scenario.runSimulation }));
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    required(problemTexts.contributions),
  );
  typeInto(contributionField(NEW_MEMBER_NUMBER), '35.000,00');
  fireEvent.click(screen.getByRole('button', { name: screenCopy.scenario.runSimulation }));
  const result = await screen.findByRole('heading', { name: screenCopy.scenario.simulationResult });
  const panel = roleAround(result, 'region');
  expect(within(panel).getAllByRole('row')).toHaveLength(MEMBER_ROW_COUNT);
  expect(panel).toHaveTextContent(screenCopy.verdict.pocketBidLimit);
  await chooseOption(
    screen.getByLabelText(screenCopy.deal.shareMode),
    shareModeLabel(ShareMode.TYPED),
  );
  fireEvent.click(screen.getByRole('button', { name: screenCopy.scenario.runSimulation }));
  await waitFor(() => {
    expect(
      roleAround(
        screen.getByRole('heading', { name: screenCopy.scenario.simulationResult }),
        'region',
      ),
    ).toHaveTextContent(groupProblemLabel(GroupProblem.TYPED_SHARES_TOTAL));
  });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});
