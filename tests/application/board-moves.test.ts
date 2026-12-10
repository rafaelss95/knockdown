import { expect, test } from 'vitest';
import type { Opportunity, Person, Ports } from '#source/application/ports.ts';
import { AbsentResourceError } from '#source/application/absent-resource-error.ts';
import { runDailyJob } from '#source/application/board-automation.ts';
import {
  activityFeed,
  moveCard,
  resumeAutomaticMoves,
  undoAutomaticMove,
} from '#source/application/board-moves.ts';
import { importLots } from '#source/application/list-import.ts';
import { updateDocuments } from '#source/application/opportunities.ts';
import { signIn } from '#source/application/people.ts';
import { ActivityKind } from '#source/application/ports.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { BoardColumn, MoveReason } from '#source/domain/board.ts';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports.ts';

const FEED_LENGTH = 20;

async function cardInDiligence(): Promise<CardSetup> {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    throw new RangeError('missing owner');
  }
  await importLots(ports, owner, group.id, [sampleLot()], 'list.csv');
  const [imported] = await ports.opportunities.forGroup(group.id);
  if (imported == null) {
    throw new RangeError('missing opportunity');
  }
  await moveCard(ports, owner, imported.id, BoardColumn.IN_ANALYSIS, '');
  const opportunity = await updateDocuments(ports, owner, imported.id, {
    noticeLink: 'https://example.test/notice.pdf',
    propertyRecordLink: 'https://example.test/record.pdf',
    sourceLink: sampleLot().link,
  });
  return { groupId: group.id, opportunity, owner, ports };
}

test('keeps a card a member moved back until a member resumes the automatic moves', async () => {
  const { opportunity, owner, ports } = await cardInDiligence();
  expect(opportunity).toMatchObject({ boardColumn: BoardColumn.DILIGENCE, isHeld: false });
  await expect(
    moveCard(ports, owner, opportunity.id, BoardColumn.IN_ANALYSIS, 'Waiting for a new record'),
  ).resolves.toMatchObject({ boardColumn: BoardColumn.IN_ANALYSIS, isHeld: true });
  await runDailyJob(ports);
  await expect(ports.opportunities.find(opportunity.id)).resolves.toMatchObject({
    boardColumn: BoardColumn.IN_ANALYSIS,
    isHeld: true,
  });
  await expect(resumeAutomaticMoves(ports, owner, opportunity.id)).resolves.toMatchObject({
    boardColumn: BoardColumn.DILIGENCE,
    isHeld: false,
  });
  await expect(
    ports.activities.latest(opportunity.id, ActivityKind.CARD_MOVED),
  ).resolves.toMatchObject({
    detail: { from: BoardColumn.IN_ANALYSIS, to: BoardColumn.DILIGENCE },
    isAutomatic: true,
  });
});

test('undoes only the latest automatic move of a card from the feed', async () => {
  const { groupId, opportunity, owner, ports } = await cardInDiligence();
  const feed = await activityFeed(ports, owner, groupId, FEED_LENGTH);
  expect(feed.filter((entry) => entry.canUndo).map((entry) => entry.activity.detail)).toEqual([
    {
      from: BoardColumn.IN_ANALYSIS,
      reason: MoveReason.DOCUMENTS_RECORDED,
      to: BoardColumn.DILIGENCE,
    },
  ]);
  const undone = await undoAutomaticMove(ports, owner, opportunity.id);
  expect(undone).toMatchObject({ boardColumn: BoardColumn.IN_ANALYSIS, isHeld: true });
  await expect(
    ports.activities.latest(opportunity.id, ActivityKind.CARD_MOVED),
  ).resolves.toMatchObject({
    detail: {
      from: BoardColumn.DILIGENCE,
      reason: MoveReason.UNDONE,
      to: BoardColumn.IN_ANALYSIS,
    },
    isAutomatic: false,
  });
  const after = await activityFeed(ports, owner, groupId, FEED_LENGTH);
  expect(after.some((entry) => entry.canUndo)).toBe(false);
  await expect(undoAutomaticMove(ports, owner, opportunity.id)).rejects.toThrow(ValidationError);
});

test('refuses to undo a card without an automatic move and hides the feed from strangers', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    return;
  }
  await importLots(ports, owner, group.id, [sampleLot()], 'list.csv');
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  await expect(undoAutomaticMove(ports, owner, opportunity?.id ?? '')).rejects.toThrow(
    ValidationError,
  );
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(activityFeed(ports, stranger, group.id, FEED_LENGTH)).rejects.toThrow(
    AbsentResourceError,
  );
});

type CardSetup = {
  groupId: string;
  opportunity: Opportunity;
  owner: Person;
  ports: Ports;
};
