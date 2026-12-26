import { expect, test } from 'vitest';
import { simulatedGroupSchema } from '#source/application/group-simulation';
import { lotViewSchema } from '#source/application/scenario-editing';
import { jsonOf } from '#tests/support/api-client';
import { lotClient, problemsOf } from '#tests/support/lot-client';
import { required } from '#tests/support/required';

const BID_IN_CENTS = 4_000_000;
const FIRST_CONTRIBUTION_IN_CENTS = 4_000_000;
const SECOND_CONTRIBUTION_IN_CENTS = 3_000_000;
const MAXIMUM_CONTRIBUTION_IN_CENTS = 6_000_000;
const FRACTION_OF_A_CENT = 1.5;
const bidTerms = { depositInCents: 500_000, paymentMethod: 'cash', stageNumber: 1 };

test('joins the deal and changes its members, share mode, and terms', async () => {
  const { client, lotPath } = await lotClient();
  const joined = await jsonOf(lotViewSchema, client.post(`${lotPath}/deal/join`, {}));
  const [member] = joined.analysis.members;
  const updated = await jsonOf(
    lotViewSchema,
    client.post(`${lotPath}/deal/members/${required(member?.personId)}`, {
      maximumContributionInCents: MAXIMUM_CONTRIBUTION_IN_CENTS,
      role: 'bidder',
      typedShareInBasisPoints: null,
    }),
  );
  const [updatedMember] = updated.analysis.members;
  expect(updatedMember).toMatchObject({
    maximumContributionInCents: MAXIMUM_CONTRIBUTION_IN_CENTS,
    role: 'bidder',
  });
  const typed = await jsonOf(
    lotViewSchema,
    client.post(`${lotPath}/deal/share-mode`, { shareMode: 'typed' }),
  );
  expect(typed.opportunity.shareMode).toBe('typed');
  await expect(
    problemsOf(client.post(`${lotPath}/deal/share-mode`, { shareMode: 'random' })),
  ).resolves.toStrictEqual(['share-mode']);
  const termed = await jsonOf(
    lotViewSchema,
    client.post(`${lotPath}/deal/terms`, {
      exitRule: 'Agreed with the lawyer',
      purchaseStructure: 'company',
    }),
  );
  expect(termed.opportunity).toMatchObject({
    exitRule: 'Agreed with the lawyer',
    purchaseStructure: 'company',
  });
});

test('simulates a group and refuses one it cannot read', async () => {
  const { client, lotPath } = await lotClient();
  const simulated = await jsonOf(
    simulatedGroupSchema,
    client.post(`${lotPath}/group-simulation`, {
      contributionsInCents: [FIRST_CONTRIBUTION_IN_CENTS, SECOND_CONTRIBUTION_IN_CENTS],
      shareMode: 'equal',
      typedSharesInBasisPoints: [null, null],
    }),
  );
  expect(simulated.problems).toStrictEqual([]);
  const simulationProblems = await Promise.all([
    problemsOf(client.post(`${lotPath}/group-simulation`, { shareMode: 'random' })),
    problemsOf(
      client.post(`${lotPath}/group-simulation`, {
        contributionsInCents: [null],
        shareMode: 'equal',
      }),
    ),
    problemsOf(
      client.post(`${lotPath}/group-simulation`, {
        contributionsInCents: 'lots',
        shareMode: 'equal',
      }),
    ),
    problemsOf(
      client.post(`${lotPath}/group-simulation`, {
        contributionsInCents: [FRACTION_OF_A_CENT],
        shareMode: 'equal',
      }),
    ),
  ]);
  expect(simulationProblems).toStrictEqual([
    ['share-mode'],
    ['contributions'],
    ['request-body'],
    ['request-body'],
  ]);
});

test('asks to confirm a placed bid', async () => {
  const { client, lotPath } = await lotClient();
  await expect(
    problemsOf(
      client.post(`${lotPath}/bids`, {
        amountInCents: BID_IN_CENTS,
        progressStatus: 'placed',
        terms: bidTerms,
      }),
    ),
  ).resolves.toStrictEqual(['bid-confirmation']);
  await expect(
    problemsOf(client.post(`${lotPath}/bids`, { amountInCents: null, progressStatus: 'planned' })),
  ).resolves.toStrictEqual(['bid']);
});

test('changes the progress status of a bid and undoes it', async () => {
  const { client, lotPath } = await lotClient();
  const placed = await jsonOf(
    lotViewSchema,
    client.post(`${lotPath}/bids`, {
      amountInCents: BID_IN_CENTS,
      isConfirmed: true,
      progressStatus: 'placed',
      terms: bidTerms,
    }),
  );
  const [bid] = placed.bids;
  expect(bid).toMatchObject({ amountInCents: BID_IN_CENTS, progressStatus: 'placed' });
  const bidPath = `${lotPath}/bids/${required(bid?.id)}`;
  const outbid = await jsonOf(
    lotViewSchema,
    client.post(`${bidPath}/progress-status`, { progressStatus: 'outbid' }),
  );
  const [lostBid] = outbid.bids;
  expect(lostBid?.progressStatus).toBe('outbid');
  await expect(
    problemsOf(client.post(`${bidPath}/progress-status`, { progressStatus: 'sideways' })),
  ).resolves.toStrictEqual(['bid-progress-status']);
  const withdrawn = await jsonOf(lotViewSchema, client.post(`${bidPath}/undo`, {}));
  expect(withdrawn.bids).toStrictEqual([]);
});
