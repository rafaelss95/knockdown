import { expect, test } from 'vitest';
import type { Opportunity, Person, Ports } from '#source/application/ports';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { runDailyJob } from '#source/application/funnel-automation';
import {
  activityFeed,
  moveCard,
  resumeAutomaticMoves,
  undoAutomaticMove,
} from '#source/application/funnel-moves';
import { updateDocuments } from '#source/application/opportunities';
import { signIn } from '#source/application/people';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind } from '#source/domain/activity';
import { FunnelColumn, MoveReason } from '#source/domain/funnel';
import { importedLot } from '#tests/support/lot-setup';
import { sampleLot } from '#tests/support/ports';

const FEED_LENGTH = 20;

async function cardInDiligence(): Promise<CardSetup> {
  const { group, opportunity: imported, owner, ports } = await importedLot();
  await moveCard(ports, owner, imported.id, FunnelColumn.IN_ANALYSIS, '');
  const opportunity = await updateDocuments(ports, owner, imported.id, {
    noticeLink: 'https://example.test/notice.pdf',
    propertyRecordLink: 'https://example.test/record.pdf',
    sourceLink: sampleLot().link,
  });
  return { groupId: group.id, opportunity, owner, ports };
}

test('keeps a card a member moved back until a member resumes the automatic moves', async () => {
  const { opportunity, owner, ports } = await cardInDiligence();
  expect(opportunity).toMatchObject({ funnelColumn: FunnelColumn.DILIGENCE, isHeld: false });
  await expect(
    moveCard(ports, owner, opportunity.id, FunnelColumn.IN_ANALYSIS, 'Waiting for a new record'),
  ).resolves.toMatchObject({ funnelColumn: FunnelColumn.IN_ANALYSIS, isHeld: true });
  await runDailyJob(ports);
  await expect(ports.opportunities.find(opportunity.id)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.IN_ANALYSIS,
    isHeld: true,
  });
  await expect(resumeAutomaticMoves(ports, owner, opportunity.id)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.DILIGENCE,
    isHeld: false,
  });
  await expect(
    ports.activities.latest(opportunity.id, ActivityKind.CARD_MOVED),
  ).resolves.toMatchObject({
    detail: { from: FunnelColumn.IN_ANALYSIS, to: FunnelColumn.DILIGENCE },
    isAutomatic: true,
  });
});

test('undoes only the latest automatic move of a card from the feed', async () => {
  const { groupId, opportunity, owner, ports } = await cardInDiligence();
  const feed = await activityFeed(ports, owner, groupId, FEED_LENGTH);
  expect(feed.filter((entry) => entry.canUndo).map((entry) => entry.activity.detail)).toEqual([
    {
      from: FunnelColumn.IN_ANALYSIS,
      reason: MoveReason.DOCUMENTS_RECORDED,
      to: FunnelColumn.DILIGENCE,
    },
  ]);
  const undone = await undoAutomaticMove(ports, owner, opportunity.id);
  expect(undone).toMatchObject({ funnelColumn: FunnelColumn.IN_ANALYSIS, isHeld: true });
  await expect(
    ports.activities.latest(opportunity.id, ActivityKind.CARD_MOVED),
  ).resolves.toMatchObject({
    detail: {
      from: FunnelColumn.DILIGENCE,
      reason: MoveReason.UNDONE,
      to: FunnelColumn.IN_ANALYSIS,
    },
    isAutomatic: false,
  });
  const after = await activityFeed(ports, owner, groupId, FEED_LENGTH);
  expect(after.some((entry) => entry.canUndo)).toBe(false);
  await expect(undoAutomaticMove(ports, owner, opportunity.id)).rejects.toThrow(ValidationError);
});

test('refuses to undo a card without an automatic move and hides the feed from strangers', async () => {
  const { group, opportunity, owner, ports } = await importedLot();
  await expect(undoAutomaticMove(ports, owner, opportunity?.id ?? '')).rejects.toThrow(
    ValidationError,
  );
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(activityFeed(ports, stranger, group.id, FEED_LENGTH)).rejects.toThrow(
    AbsentResourceError,
  );
});

type CardSetup = { groupId: string; opportunity: Opportunity; owner: Person; ports: Ports };
