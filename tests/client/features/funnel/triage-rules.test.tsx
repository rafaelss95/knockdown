import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import {
  decisionRuleLabel,
  decisionSubjectLabel,
  funnelColumnLabel,
  funnelRuleLabel,
} from '#source/client/texts/group-labels';
import { propertyKindLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { DecisionRule, DecisionSubject } from '#source/domain/decision';
import { FunnelColumn } from '#source/domain/funnel';
import { PropertyKind } from '#source/domain/lot';
import { markupProblems } from '#tests/client/clean-markup';
import {
  chooseOption,
  keepEditing,
  moneyLabel,
  openDialog,
  startingWith,
  typeInto,
} from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { FIRST_EMAIL, referenceDeal } from '#tests/support/deal-setup';
import { OTHER_CITY, SAMPLE_CITY } from '#tests/support/fake';
import { required } from '#tests/support/required';

const SECOND_EMAIL = 'second@example.test';
async function openedRules(email: string): Promise<HTMLElement> {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, email);
  openApplication(`/groups/${opportunity.groupId}/funnel`);
  await screen.findByRole('button', { name: copy.funnel.rulesAndAutomation });
  return openDialog(document.body, copy.funnel.rulesAndAutomation);
}

test('shows a partner the group vote rules without the way to change them', async () => {
  const rules = await openedRules(SECOND_EMAIL);
  await expect(within(rules).findByText(screenCopy.decision.adminOnlyRules)).resolves.toBeVisible();
  expect(
    within(rules).queryByRole('combobox', {
      name: decisionSubjectLabel(DecisionSubject.ENTER_AUCTION),
    }),
  ).toBeNull();
  expect(
    within(rules).getByText(decisionSubjectLabel(DecisionSubject.ENTER_AUCTION)),
  ).toBeVisible();
});

test('shows the rules of each column and edits the saved search', async () => {
  const rules = await openedRules(FIRST_EMAIL);
  await expect(within(rules).findByText(copy.funnel.columnRules)).resolves.toBeVisible();
  const diligence = within(rules).getByRole('button', {
    name: funnelColumnLabel(FunnelColumn.DILIGENCE),
  });
  expect(diligence).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(diligence);
  await expect(
    within(rules).findByText(funnelRuleLabel(FunnelColumn.DILIGENCE)),
  ).resolves.toBeVisible();
  expect(diligence).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(
    within(rules).getByRole('button', { name: funnelColumnLabel(FunnelColumn.DISCOVERED) }),
  );
  await editSavedSearch(rules);
  await waitFor(() => {
    expect(
      within(rules).getByRole('button', { name: startingWith(screenCopy.search.label) }),
    ).toHaveTextContent(`TO, PI, ${SAMPLE_CITY}, ${OTHER_CITY}`);
  });
  expect(screen.getByRole('dialog', { name: copy.funnel.rulesAndAutomation })).toBeVisible();
});

test('changes the group vote and asks before it drops another change', async () => {
  const rules = await openedRules(FIRST_EMAIL);
  const [vote] = await within(rules).findAllByRole('combobox');
  await chooseOption(required(vote), decisionRuleLabel(DecisionRule.MAJORITY_OF_SHARES));
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.click(within(rules).getByRole('button', { name: copy.action.save }));
  await expect(screen.findByText(copy.funnel.rulesSaved)).resolves.toBeVisible();
  const reopened = await openDialog(document.body, copy.funnel.rulesAndAutomation);
  const [savedVote] = await within(reopened).findAllByRole('combobox');
  expect(savedVote).toHaveTextContent(decisionRuleLabel(DecisionRule.MAJORITY_OF_SHARES));
  await chooseOption(required(savedVote), screenCopy.filter.anyChoice);
  await discardedAfterAsking(reopened);
  const third = await openDialog(document.body, copy.funnel.rulesAndAutomation);
  await within(third).findAllByRole('combobox');
  fireEvent.click(within(third).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: copy.funnel.rulesAndAutomation })).toBeNull();
  });
});

async function discardedAfterAsking(rules: HTMLElement): Promise<void> {
  fireEvent.click(within(rules).getByRole('button', { name: copy.action.cancel }));
  const ask = await screen.findByRole('alertdialog', { name: copy.common.discardTitle });
  await keepEditing(ask);
  fireEvent.click(within(rules).getByRole('button', { name: copy.action.cancel }));
  fireEvent.click(
    within(await screen.findByRole('alertdialog', { name: copy.common.discardTitle })).getByRole(
      'button',
      { name: copy.action.confirm },
    ),
  );
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: copy.funnel.rulesAndAutomation })).toBeNull();
  });
}

async function editSavedSearch(rules: HTMLElement): Promise<void> {
  const search = await openDialog(
    rules,
    startingWith(screenCopy.search.label),
    screenCopy.search.edit,
  );
  typeInto(within(search).getByLabelText(screenCopy.address.states), 'to, pi');
  typeInto(
    within(search).getByLabelText(screenCopy.address.cities),
    `${SAMPLE_CITY}, , ${OTHER_CITY}`,
  );
  fireEvent.click(
    within(search).getByRole('checkbox', { name: propertyKindLabel(PropertyKind.APARTMENT) }),
  );
  typeInto(within(search).getByLabelText(moneyLabel(screenCopy.filter.maximumPrice)), '150.000,00');
  fireEvent.click(within(search).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: screenCopy.search.edit })).toBeNull();
  });
}
