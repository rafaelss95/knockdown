import { expect, test } from 'vitest';
import type { Person, Ports } from '#source/application/ports.ts';
import { AbsentResourceError } from '#source/application/absent-resource-error.ts';
import { archivedLots, archiveLots, restoreLot } from '#source/application/lot-archive.ts';
import { createOpportunity, listOpportunities } from '#source/application/opportunities.ts';
import { signIn } from '#source/application/people.ts';
import { runDailyJob } from '#source/application/pipeline-automation.ts';
import { activityFeed, classifyLots, moveCard } from '#source/application/pipeline-moves.ts';
import { ActivityKind } from '#source/application/ports.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { SelectionProblem } from '#source/domain/lot-selection.ts';
import { ManualMoveProblem, PipelineColumn } from '#source/domain/pipeline.ts';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports.ts';

const FEED_LENGTH = 20;
const LOT_COUNT = 3;
const TOO_MANY_COUNT = 201;
const links = { noticeLink: '', propertyRecordLink: '' };

async function groupWithLots(count: number): Promise<LotsSetup> {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, [
    'owner@example.test',
    'partner@example.test',
  ]);
  const [owner, partner] = people;
  if (owner == null || partner == null) {
    throw new RangeError('the group needs two people');
  }
  const opportunityIds: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const lot = sampleLot({ sourceIdentifier: `lot-${String(index)}` });
    const created = await createOpportunity(ports, owner, group.id, lot, links);
    opportunityIds.push(created.id);
  }
  return { groupId: group.id, opportunityIds, owner, partner, ports };
}

async function listedIds(setup: LotsSetup): Promise<readonly string[]> {
  const items = await listOpportunities(setup.ports, setup.owner, setup.groupId);
  return items.map((item) => item.opportunity.id);
}

test('archives the chosen lots, hides them from the list, and restores one where it was', async () => {
  const setup = await groupWithLots(LOT_COUNT);
  const { groupId, owner, partner, ports } = setup;
  const [first = '', second = '', third = ''] = setup.opportunityIds;
  await moveCard(ports, owner, second, PipelineColumn.DILIGENCE, '');
  await expect(archiveLots(ports, partner, groupId, [first, second])).resolves.toEqual({
    changedCount: 2,
    keptCount: 0,
  });
  await expect(listedIds(setup)).resolves.toEqual([third]);
  await expect(archiveLots(ports, owner, groupId, [second, third])).resolves.toEqual({
    changedCount: 1,
    keptCount: 1,
  });
  const archived = await archivedLots(ports, owner, groupId);
  expect(archived.map((lot) => [lot.id, lot.archivedByName])).toEqual([
    [third, 'owner'],
    [first, 'partner'],
    [second, 'partner'],
  ]);
  expect(archived[0]?.lot.sourceIdentifier).toBe('lot-2');
  const left = await restoreLot(ports, owner, second);
  expect(left.map((lot) => lot.id)).toEqual([third, first]);
  await expect(listedIds(setup)).resolves.toEqual([second]);
  await expect(ports.opportunities.find(second)).resolves.toMatchObject({
    archive: null,
    pipelineColumn: PipelineColumn.DILIGENCE,
  });
  const feed = await activityFeed(ports, owner, groupId, FEED_LENGTH);
  expect(
    feed
      .map((entry) => entry.activity.kind)
      .filter((kind) => kind === ActivityKind.LOT_ARCHIVED || kind === ActivityKind.LOT_RESTORED),
  ).toEqual([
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
    pipelineColumn: before?.pipelineColumn,
  });
  await expect(moveCard(ports, owner, lotId, PipelineColumn.DILIGENCE, '')).rejects.toEqual(
    new ValidationError([SelectionProblem.ARCHIVED]),
  );
  await expect(
    classifyLots(ports, owner, groupId, {
      opportunityIds: [lotId],
      reason: '',
      to: PipelineColumn.DILIGENCE,
    }),
  ).rejects.toEqual(new ValidationError([SelectionProblem.ARCHIVED]));
  await restoreLot(ports, owner, lotId);
  await expect(restoreLot(ports, owner, lotId)).rejects.toEqual(
    new ValidationError([SelectionProblem.ACTIVE]),
  );
});

test('moves the chosen lots to one column and keeps those already there', async () => {
  const { groupId, opportunityIds, owner, ports } = await groupWithLots(LOT_COUNT);
  const [first = '', second = '', third = ''] = opportunityIds;
  await moveCard(ports, owner, third, PipelineColumn.IN_ANALYSIS, '');
  await expect(
    classifyLots(ports, owner, groupId, {
      opportunityIds: [first, second, third],
      reason: '',
      to: PipelineColumn.IN_ANALYSIS,
    }),
  ).resolves.toEqual({ changedCount: 2, keptCount: 1 });
  const columns = await Promise.all(
    opportunityIds.map(async (opportunityId) => {
      const opportunity = await ports.opportunities.find(opportunityId);
      return opportunity?.pipelineColumn;
    }),
  );
  expect(columns).toEqual([
    PipelineColumn.IN_ANALYSIS,
    PipelineColumn.IN_ANALYSIS,
    PipelineColumn.IN_ANALYSIS,
  ]);
  await expect(ports.activities.latest(first, ActivityKind.CARD_MOVED)).resolves.toMatchObject({
    detail: { reason: '', to: PipelineColumn.IN_ANALYSIS },
    isAutomatic: false,
  });
  const backward = {
    opportunityIds: [first, second],
    reason: ' ',
    to: PipelineColumn.DISCOVERED,
  };
  await expect(classifyLots(ports, owner, groupId, backward)).rejects.toEqual(
    new ValidationError([ManualMoveProblem.REASON_REQUIRED]),
  );
  await expect(ports.opportunities.find(first)).resolves.toMatchObject({
    pipelineColumn: PipelineColumn.IN_ANALYSIS,
  });
  await expect(
    classifyLots(ports, owner, groupId, { ...backward, reason: 'Edital novo' }),
  ).resolves.toEqual({ changedCount: 2, keptCount: 0 });
  await expect(ports.opportunities.find(second)).resolves.toMatchObject({
    isHeld: true,
    pipelineColumn: PipelineColumn.DISCOVERED,
  });
});

test('refuses an empty, repeated, or oversized selection and lots outside the group', async () => {
  const setup = await groupWithLots(1);
  const { groupId, opportunityIds, owner, ports } = setup;
  const [lotId = ''] = opportunityIds;
  const selectionError = new ValidationError([SelectionProblem.SELECTION]);
  await expect(archiveLots(ports, owner, groupId, [])).rejects.toEqual(selectionError);
  await expect(archiveLots(ports, owner, groupId, [lotId, lotId])).rejects.toEqual(selectionError);
  await expect(archiveLots(ports, owner, groupId, [''])).rejects.toEqual(selectionError);
  const tooMany = Array.from({ length: TOO_MANY_COUNT }, (_, index) => `lot-${String(index)}`);
  await expect(archiveLots(ports, owner, groupId, tooMany)).rejects.toEqual(selectionError);
  await expect(archiveLots(ports, owner, groupId, ['unknown-lot'])).rejects.toThrow(
    AbsentResourceError,
  );
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(archiveLots(ports, stranger, groupId, [lotId])).rejects.toThrow(AbsentResourceError);
  await expect(archivedLots(ports, stranger, groupId)).rejects.toThrow(AbsentResourceError);
  await expect(restoreLot(ports, stranger, lotId)).rejects.toThrow(AbsentResourceError);
  await expect(listedIds(setup)).resolves.toEqual([lotId]);
});

type LotsSetup = {
  groupId: string;
  opportunityIds: readonly string[];
  owner: Person;
  partner: Person;
  ports: Ports;
};
