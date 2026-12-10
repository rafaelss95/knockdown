import { expect, test } from 'vitest';
import type { Person, Ports, PurchaseGroup } from '#source/application/ports.ts';
import { AbsentResourceError } from '#source/application/absent-resource-error.ts';
import { moveCard } from '#source/application/board-moves.ts';
import { importLots } from '#source/application/list-import.ts';
import {
  createOpportunity,
  listOpportunities,
  updateDocuments,
} from '#source/application/opportunities.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { BoardColumn } from '#source/domain/board.ts';
import { LotSource } from '#source/domain/lot.ts';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports.ts';

const NOTICE_LINK = 'https://example.test/notice.pdf';
const RECORD_LINK = 'https://example.test/record.pdf';

async function setup(): Promise<Setup> {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, [
    'owner@example.test',
    'partner@example.test',
  ]);
  const [owner] = people;
  if (owner == null) {
    throw new RangeError('missing owner');
  }
  return { group, owner, ports };
}

test('creates a manual opportunity once and keeps its first version', async () => {
  const { group, owner, ports } = await setup();
  const lot = sampleLot({ source: LotSource.MANUAL, sourceIdentifier: 'auctioneer-42' });
  const links = { noticeLink: ` ${NOTICE_LINK} `, propertyRecordLink: '' };
  const opportunity = await createOpportunity(ports, owner, group.id, lot, links);
  expect(opportunity).toMatchObject({
    boardColumn: BoardColumn.DISCOVERED,
    noticeLink: NOTICE_LINK,
  });
  await expect(ports.opportunities.versions(opportunity.id)).resolves.toMatchObject([
    { changedFields: [], origin: 'manual' },
  ]);
  await expect(createOpportunity(ports, owner, group.id, lot, links)).rejects.toThrow(
    ValidationError,
  );
});

test('lists opportunities with their analysis and triage', async () => {
  const { group, owner, ports } = await setup();
  await importLots(ports, owner, group.id, [sampleLot()], 'list.csv');
  const [item] = await listOpportunities(ports, owner, group.id);
  expect(item?.myTriageChoice).toBeNull();
  const people = await ports.groups.members(group.id);
  expect(item?.triage.pendingPersonIds).toEqual(people.map((person) => person.id));
  expect(item?.analysis.bidInCents).toBe(sampleLot().priceInCents);
});

test('moves a card by hand only with a reason when it goes back or out', async () => {
  const { group, owner, ports } = await setup();
  await importLots(ports, owner, group.id, [sampleLot()], 'list.csv');
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  const id = opportunity?.id ?? '';
  await expect(moveCard(ports, owner, id, BoardColumn.DISCARDED, ' ')).rejects.toThrow(
    ValidationError,
  );
  const moved = await moveCard(ports, owner, id, BoardColumn.DISCARDED, 'Too far from the center');
  expect(moved.boardColumn).toBe(BoardColumn.DISCARDED);
  await expect(moveCard(ports, owner, 'missing', BoardColumn.WON, '')).rejects.toThrow(
    AbsentResourceError,
  );
});

test('records the document links and moves an analyzed card to diligence', async () => {
  const { group, owner, ports } = await setup();
  await importLots(ports, owner, group.id, [sampleLot()], 'list.csv');
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  const id = opportunity?.id ?? '';
  await moveCard(ports, owner, id, BoardColumn.IN_ANALYSIS, '');
  const updated = await updateDocuments(ports, owner, id, {
    noticeLink: NOTICE_LINK,
    propertyRecordLink: RECORD_LINK,
    sourceLink: ' https://example.test/lot ',
  });
  expect(updated.boardColumn).toBe(BoardColumn.DILIGENCE);
  expect(updated.lot.link).toBe('https://example.test/lot');
});

type Setup = {
  group: PurchaseGroup;
  owner: Person;
  ports: Ports;
};
