import { expect, test } from 'vitest';
import type { Person, Ports, PurchaseGroup } from '#source/application/ports';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { moveCard } from '#source/application/funnel-moves';
import { importLots } from '#source/application/list-import';
import {
  createOpportunity,
  listOpportunities,
  updateDocuments,
} from '#source/application/opportunities';
import { ValidationError } from '#source/application/validation-error';
import { FunnelColumn } from '#source/domain/funnel';
import { LotSource } from '#source/domain/lot';
import { importedSampleLot, partnerGroup } from '#tests/support/lot-setup';
import { sampleLot } from '#tests/support/ports';

const NOTICE_LINK = 'https://example.test/notice.pdf';
const RECORD_LINK = 'https://example.test/record.pdf';

async function setup(): Promise<Setup> {
  const { group, owner, ports } = await partnerGroup();
  return { group, owner, ports };
}

test('creates a manual opportunity once and keeps its first version', async () => {
  const { group, owner, ports } = await setup();
  const lot = sampleLot({ source: LotSource.MANUAL, sourceIdentifier: 'auctioneer-42' });
  const links = { noticeLink: ` ${NOTICE_LINK} `, propertyRecordLink: '' };
  const opportunity = await createOpportunity(ports, owner, group.id, lot, links);
  expect(opportunity).toMatchObject({
    funnelColumn: FunnelColumn.DISCOVERED,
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
  const { id } = await importedSampleLot(ports, owner, group.id);
  await expect(moveCard(ports, owner, id, FunnelColumn.DISCARDED, ' ')).rejects.toThrow(
    ValidationError,
  );
  const moved = await moveCard(ports, owner, id, FunnelColumn.DISCARDED, 'Too far from the center');
  expect(moved.funnelColumn).toBe(FunnelColumn.DISCARDED);
  await expect(moveCard(ports, owner, 'missing', FunnelColumn.WON, '')).rejects.toThrow(
    AbsentResourceError,
  );
});

test('records the document links and moves an analyzed card to diligence', async () => {
  const { group, owner, ports } = await setup();
  const { id } = await importedSampleLot(ports, owner, group.id);
  await moveCard(ports, owner, id, FunnelColumn.IN_ANALYSIS, '');
  const updated = await updateDocuments(ports, owner, id, {
    noticeLink: NOTICE_LINK,
    propertyRecordLink: RECORD_LINK,
    sourceLink: ' https://example.test/lot ',
  });
  expect(updated.funnelColumn).toBe(FunnelColumn.DILIGENCE);
  expect(updated.lot.link).toBe('https://example.test/lot');
});

type Setup = { group: PurchaseGroup; owner: Person; ports: Ports };
