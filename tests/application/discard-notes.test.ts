import { expect, test } from 'vitest';
import { archivedLotCount, discardNotes } from '#source/application/discard-notes';
import { automaticActivity } from '#source/application/funnel-automation';
import { moveCard } from '#source/application/funnel-moves';
import { archiveLots } from '#source/application/lot-archive';
import { ActivityKind } from '#source/domain/activity';
import { MoveReason, FunnelColumn } from '#source/domain/funnel';
import { importLots, ownerGroup } from '#tests/support/lot-setup';
import { sampleLot } from '#tests/support/ports';
import { required } from '#tests/support/required';

const DISCARDED_COUNT = 2;
const ARCHIVED_COUNT = 2;
const SOURCE_IDENTIFIERS = ['2000000000001', '2000000000002', '2000000000003'] as const;

test('says why each lot in the discarded column is there and leaves the others out', async () => {
  const { group, owner, ports } = await ownerGroup();
  await importLots(ports, owner, group.id, {
    lots: SOURCE_IDENTIFIERS.map((sourceIdentifier) => sampleLot({ sourceIdentifier })),
    origin: 'list.csv',
  });
  const opportunities = await ports.opportunities.forGroup(group.id);
  const [firstLot, secondLot, thirdLot] = opportunities;
  const byMember = required(firstLot);
  const byVerdict = required(secondLot);
  const kept = required(thirdLot);
  await moveCard(ports, owner, byMember.id, {
    reason: 'Too far from the beach',
    to: FunnelColumn.DISCARDED,
  });
  const now = ports.clock();
  await ports.opportunities.update(
    { ...byVerdict, funnelColumn: FunnelColumn.DISCARDED, updatedAt: now },
    { at: now, by: null },
  );
  await ports.activities.add(
    automaticActivity(byVerdict, ActivityKind.CARD_MOVED, now, {
      from: byVerdict.funnelColumn,
      reason: MoveReason.VERDICT_LOSS,
      to: FunnelColumn.DISCARDED,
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
  await expect(discardNotes(ports, owner, group.id)).resolves.toStrictEqual([
    expect.objectContaining({ opportunityId: byVerdict.id }),
  ]);
});
