import { expect, test, vi } from 'vitest';
import type { Ports } from '#source/application/ports';
import type { Person } from '#source/application/stored-records';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { runDailyJob } from '#source/application/funnel-automation';
import { moveLots, moveCard } from '#source/application/funnel-moves';
import { archiveLots, restoreLots } from '#source/application/lot-archive';
import { createOpportunity, listOpportunities } from '#source/application/opportunities';
import { signIn } from '#source/application/people';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind } from '#source/domain/activity';
import { ManualMoveProblem, FunnelColumn } from '#source/domain/funnel';
import { SelectionProblem } from '#source/domain/lot-selection';
import { LotStatus, lotStatuses } from '#source/domain/lot-status';
import { partnerGroup } from '#tests/support/lot-setup';
import { sampleLot } from '#tests/support/ports';
import { required } from '#tests/support/required';

const FEED_LENGTH = 20;
const LOT_COUNT = 3;
const MOVE_ATTEMPT_COUNT = 2;

async function groupWithLots(count: number): Promise<LotsSetup> {
  const { group, owner, partner, ports } = await partnerGroup();
  const opportunityIds: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const lot = sampleLot({ sourceIdentifier: `lot-${String(index)}` });
    const created = await createOpportunity(ports, owner, group.id, lot);
    opportunityIds.push(created.id);
  }
  return { groupId: group.id, opportunityIds, owner, partner, ports };
}

async function listedIds(setup: LotsSetup): Promise<ReadonlyArray<string>> {
  const items = await listOpportunities(setup.ports, setup.owner, setup.groupId);
  return items.map((item) => item.opportunity.id);
}

async function archiveFeed(setup: LotsSetup): Promise<ReadonlyArray<ActivityKind>> {
  const feedEntries = await setup.ports.activities.feed(
    setup.groupId,
    [ActivityKind.LOT_ARCHIVED, ActivityKind.LOT_RESTORED],
    FEED_LENGTH,
  );
  return feedEntries.map((activity) => activity.kind);
}

test('archives the chosen lots, hides them from the list, and restores one where it was', async () => {
  const setup = await groupWithLots(LOT_COUNT);
  const { groupId, owner, partner, ports } = setup;
  const [first = '', second = '', third = ''] = setup.opportunityIds;
  await moveCard(ports, owner, second, { reason: '', to: FunnelColumn.DILIGENCE });
  await expect(archiveLots(ports, partner, groupId, [first, second])).resolves.toStrictEqual({
    changedCount: 2,
    keptCount: 0,
  });
  await expect(listedIds(setup)).resolves.toStrictEqual([third]);
  await expect(archiveLots(ports, owner, groupId, [second, third])).resolves.toStrictEqual({
    changedCount: 1,
    keptCount: 1,
  });
  const archived = await listOpportunities(ports, owner, groupId, [LotStatus.ARCHIVED]);
  expect(archived.map((item) => [item.opportunity.id, item.archive?.archivedByName])).toStrictEqual(
    [
      [first, 'partner'],
      [second, 'partner'],
      [third, 'owner'],
    ],
  );
  await expect(restoreLots(ports, owner, groupId, [second, third])).resolves.toStrictEqual({
    changedCount: 2,
    keptCount: 0,
  });
  await expect(restoreLots(ports, owner, groupId, [second, first])).resolves.toStrictEqual({
    changedCount: 1,
    keptCount: 1,
  });
  await expect(listedIds(setup)).resolves.toStrictEqual([first, second, third]);
  const everything = await listOpportunities(ports, owner, groupId, lotStatuses);
  expect(everything.map((item) => item.archive)).toStrictEqual([null, null, null]);
  await expect(ports.opportunities.find(second)).resolves.toMatchObject({
    archive: null,
    funnelColumn: FunnelColumn.DILIGENCE,
  });
  await expect(archiveFeed(setup)).resolves.toStrictEqual([
    ActivityKind.LOT_RESTORED,
    ActivityKind.LOT_RESTORED,
    ActivityKind.LOT_RESTORED,
    ActivityKind.LOT_ARCHIVED,
    ActivityKind.LOT_ARCHIVED,
    ActivityKind.LOT_ARCHIVED,
  ]);
});

test('keeps an archived lot still and out of moves until it is restored', async () => {
  const { groupId, opportunityIds, owner, ports } = await groupWithLots(1);
  const [lotId = ''] = opportunityIds;
  const before = await ports.opportunities.find(lotId);
  await archiveLots(ports, owner, groupId, [lotId]);
  await runDailyJob(ports);
  await expect(ports.opportunities.find(lotId)).resolves.toMatchObject({
    funnelColumn: before?.funnelColumn,
  });
  await expect(
    moveCard(ports, owner, lotId, { reason: '', to: FunnelColumn.DILIGENCE }),
  ).rejects.toStrictEqual(new ValidationError([SelectionProblem.ARCHIVED]));
  await expect(
    moveLots(ports, owner, groupId, {
      opportunityIds: [lotId],
      reason: '',
      to: FunnelColumn.DILIGENCE,
    }),
  ).rejects.toStrictEqual(new ValidationError([SelectionProblem.ARCHIVED]));
  await restoreLots(ports, owner, groupId, [lotId]);
  await expect(restoreLots(ports, owner, groupId, [lotId])).resolves.toStrictEqual({
    changedCount: 0,
    keptCount: 1,
  });
});

test('moves the chosen lots to one column and keeps those already there', async () => {
  const { groupId, opportunityIds, owner, ports } = await groupWithLots(LOT_COUNT);
  const [first = '', second = '', third = ''] = opportunityIds;
  await moveCard(ports, owner, third, { reason: '', to: FunnelColumn.IN_ANALYSIS });
  await expect(
    moveLots(ports, owner, groupId, {
      opportunityIds: [first, second, third],
      reason: '',
      to: FunnelColumn.IN_ANALYSIS,
    }),
  ).resolves.toStrictEqual({ changedCount: 2, keptCount: 1 });
  const columns = await Promise.all(
    opportunityIds.map(async (opportunityId) => {
      const opportunity = await ports.opportunities.find(opportunityId);
      return opportunity?.funnelColumn;
    }),
  );
  expect(columns).toStrictEqual([
    FunnelColumn.IN_ANALYSIS,
    FunnelColumn.IN_ANALYSIS,
    FunnelColumn.IN_ANALYSIS,
  ]);
  await expect(ports.activities.latest(first, ActivityKind.CARD_MOVED)).resolves.toMatchObject({
    detail: { reason: '', to: FunnelColumn.IN_ANALYSIS },
    isAutomatic: false,
  });
  const backward = { opportunityIds: [first, second], reason: ' ', to: FunnelColumn.DISCOVERED };
  await expect(moveLots(ports, owner, groupId, backward)).rejects.toStrictEqual(
    new ValidationError([ManualMoveProblem.REASON_REQUIRED]),
  );
  await expect(ports.opportunities.find(first)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.IN_ANALYSIS,
  });
  await expect(
    moveLots(ports, owner, groupId, { ...backward, reason: 'Edital novo' }),
  ).resolves.toStrictEqual({ changedCount: 2, keptCount: 0 });
  await expect(ports.opportunities.find(second)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.DISCOVERED,
    isHeld: true,
  });
});

test('refuses an empty or repeated selection and lots outside the group', async () => {
  const setup = await groupWithLots(1);
  const { groupId, opportunityIds, owner, ports } = setup;
  const [lotId = ''] = opportunityIds;
  const selectionError = new ValidationError([SelectionProblem.SELECTION]);
  await expect(archiveLots(ports, owner, groupId, [])).rejects.toStrictEqual(selectionError);
  await expect(archiveLots(ports, owner, groupId, [lotId, lotId])).rejects.toStrictEqual(
    selectionError,
  );
  await expect(archiveLots(ports, owner, groupId, ['unknown-lot'])).rejects.toThrow(
    AbsentResourceError,
  );
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(archiveLots(ports, stranger, groupId, [lotId])).rejects.toThrow(AbsentResourceError);
  await expect(restoreLots(ports, stranger, groupId, [lotId])).rejects.toThrow(AbsentResourceError);
  await expect(restoreLots(ports, owner, groupId, [])).rejects.toStrictEqual(selectionError);
  await expect(listedIds(setup)).resolves.toStrictEqual([lotId]);
});

test('moves every chosen lot in one write, so a failure moves none of them', async () => {
  const { groupId, opportunityIds, owner, ports } = await groupWithLots(LOT_COUNT);
  const [first = '', second = ''] = opportunityIds;
  const moveCards = vi
    .spyOn(ports.opportunities, 'moveCards')
    .mockRejectedValueOnce(new TypeError('Database unavailable.'));
  const request = { opportunityIds: [first, second], reason: '', to: FunnelColumn.IN_ANALYSIS };
  await expect(moveLots(ports, owner, groupId, request)).rejects.toThrow(TypeError);
  const untouched = await Promise.all(
    [first, second].map((opportunityId) => ports.opportunities.find(opportunityId)),
  );
  expect(untouched.map((opportunity) => opportunity?.funnelColumn)).toStrictEqual([
    FunnelColumn.DISCOVERED,
    FunnelColumn.DISCOVERED,
  ]);
  await moveLots(ports, owner, groupId, request);
  expect(moveCards).toHaveBeenCalledTimes(MOVE_ATTEMPT_COUNT);
  const [movedCards] = required(moveCards.mock.lastCall);
  expect(movedCards).toHaveLength(request.opportunityIds.length);
});

type LotsSetup = {
  groupId: string;
  opportunityIds: ReadonlyArray<string>;
  owner: Person;
  partner: Person;
  ports: Ports;
};
