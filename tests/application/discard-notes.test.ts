import { expect, test } from 'vitest';
import { archivedLotCount, discardNotes } from '#source/application/discard-notes';
import { importLots } from '#source/application/list-import';
import { archiveLots } from '#source/application/lot-archive';
import { automaticActivity } from '#source/application/pipeline-automation';
import { moveCard } from '#source/application/pipeline-moves';
import { ActivityKind } from '#source/domain/activity';
import { MoveReason, PipelineColumn } from '#source/domain/pipeline';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports';

const DISCARDED_COUNT = 2;
const ARCHIVED_COUNT = 2;
const SOURCE_IDENTIFIERS = ['2000000000001', '2000000000002', '2000000000003'] as const;

test('says why each lot in the discarded column is there and leaves the others out', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    throw new RangeError('missing owner');
  }
  await importLots(
    ports,
    owner,
    group.id,
    SOURCE_IDENTIFIERS.map((sourceIdentifier) => sampleLot({ sourceIdentifier })),
    'list.csv',
  );
  const [byMember, byVerdict, kept] = await ports.opportunities.forGroup(group.id);
  if (byMember == null || byVerdict == null || kept == null) {
    throw new RangeError('missing lots');
  }
  await moveCard(ports, owner, byMember.id, PipelineColumn.DISCARDED, 'Too far from the beach');
  const now = ports.clock();
  await ports.opportunities.update(
    {
      ...byVerdict,
      pipelineColumn: PipelineColumn.DISCARDED,
      updatedAt: now,
    },
    { at: now, by: null },
  );
  await ports.activities.add(
    automaticActivity(byVerdict, ActivityKind.CARD_MOVED, now, {
      from: byVerdict.pipelineColumn,
      reason: MoveReason.VERDICT_LOSS,
      to: PipelineColumn.DISCARDED,
    }),
  );
  const notes = await discardNotes(ports, owner, group.id);
  expect(notes).toHaveLength(DISCARDED_COUNT);
  expect(notes.find((note) => note.opportunityId === byMember.id)).toMatchObject({
    automaticReason: null,
    movedByName: owner.displayName,
    reasonText: 'Too far from the beach',
  });
  expect(notes.find((note) => note.opportunityId === byVerdict.id)).toMatchObject({
    automaticReason: MoveReason.VERDICT_LOSS,
    movedByName: null,
    reasonText: null,
  });
  await expect(archivedLotCount(ports, owner, group.id)).resolves.toBe(0);
  await archiveLots(ports, owner, group.id, [byMember.id, kept.id]);
  await expect(archivedLotCount(ports, owner, group.id)).resolves.toBe(ARCHIVED_COUNT);
  await expect(discardNotes(ports, owner, group.id)).resolves.toEqual([
    expect.objectContaining({ opportunityId: byVerdict.id }),
  ]);
});
