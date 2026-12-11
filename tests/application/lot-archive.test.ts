import { expect, test } from 'vitest';
import type { Person, Ports } from '#source/application/ports';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { archiveLots, restoreLots } from '#source/application/lot-archive';
import { createOpportunity, listOpportunities } from '#source/application/opportunities';
import { signIn } from '#source/application/people';
import { runDailyJob } from '#source/application/pipeline-automation';
import { activityFeed, classifyLots, moveCard } from '#source/application/pipeline-moves';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind } from '#source/domain/activity';
import { SelectionProblem } from '#source/domain/lot-selection';
import { LotStanding, lotStandings } from '#source/domain/lot-standing';
import { ManualMoveProblem, PipelineColumn } from '#source/domain/pipeline';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports';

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
  const archived = await listOpportunities(ports, owner, groupId, [LotStanding.ARCHIVED]);
  expect(archived.map((item) => [item.opportunity.id, item.archive?.archivedByName])).toEqual([
    [first, 'partner'],
    [second, 'partner'],
    [third, 'owner'],
  ]);
  await expect(restoreLots(ports, owner, groupId, [second, third])).resolves.toEqual({
    changedCount: 2,
    keptCount: 0,
  });
  await expect(restoreLots(ports, owner, groupId, [second, first])).resolves.toEqual({
    changedCount: 1,
    keptCount: 1,
  });
  await expect(listedIds(setup)).resolves.toEqual([first, second, third]);
  const everything = await listOpportunities(ports, owner, groupId, lotStandings);
  expect(everything.map((item) => item.archive)).toEqual([null, null, null]);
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
  await restoreLots(ports, owner, groupId, [lotId]);
  await expect(restoreLots(ports, owner, groupId, [lotId])).resolves.toEqual({
    changedCount: 0,
    keptCount: 1,
  });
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
  await expect(restoreLots(ports, stranger, groupId, [lotId])).rejects.toThrow(AbsentResourceError);
  await expect(restoreLots(ports, owner, groupId, [])).rejects.toEqual(selectionError);
  await expect(listedIds(setup)).resolves.toEqual([lotId]);
});

type LotsSetup = {
  groupId: string;
  opportunityIds: readonly string[];
  owner: Person;
  partner: Person;
  ports: Ports;
};
