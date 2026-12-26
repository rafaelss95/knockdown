import type { ImportSummary } from '#source/application/list-import';
import type { Ports } from '#source/application/ports';
import type { Opportunity, Person, PurchaseGroup } from '#source/application/stored-records';
import type { Lot } from '#source/domain/lot';
import { finishListImport, importListPart } from '#source/application/list-import';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports';

export async function importLots(
  ports: Ports,
  actor: Person,
  groupId: string,
  { lots, origin, rejectedRowCount = 0 }: SampleImport,
): Promise<ImportSummary> {
  const summary = await importListPart(ports, actor, groupId, { lots, origin });
  return finishListImport(ports, actor, groupId, {
    fileId: '',
    listedIdentifiers: lots.map((lot) => lot.sourceIdentifier),
    origin,
    rejectedRowCount,
    states: lots.map((lot) => lot.state),
    summary,
  });
}

export async function importedSampleLot(
  ports: Ports,
  person: Person,
  groupId: string,
  overrides: Partial<Lot> = {},
): Promise<Opportunity> {
  await importLots(ports, person, groupId, { lots: [sampleLot(overrides)], origin: 'list.csv' });
  const [opportunity] = await ports.opportunities.forGroup(groupId);
  if (opportunity == null) {
    throw new RangeError('The import creates one lot.');
  }
  return opportunity;
}

export async function ownerGroup(ports: Ports = testPorts()): Promise<OwnerGroup> {
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    throw new RangeError('Missing owner.');
  }
  return { group, owner, ports };
}

export async function partnerGroup(ports: Ports = testPorts()): Promise<PartnerGroup> {
  const { group, people } = await groupWithPeople(ports, [
    'owner@example.test',
    'partner@example.test',
  ]);
  const [owner, partner] = people;
  if (owner == null || partner == null) {
    throw new RangeError('The group needs two people.');
  }
  return { group, owner, partner, ports };
}

export async function trioGroup(ports: Ports = testPorts()): Promise<TrioGroup> {
  const { group, people } = await groupWithPeople(ports, [
    'owner@example.test',
    'partner@example.test',
    'third@example.test',
  ]);
  const [owner, partner, third] = people;
  if (owner == null || partner == null || third == null) {
    throw new RangeError('The group needs three people.');
  }
  return { group, owner, partner, ports, third };
}

export async function importedLot(ports: Ports = testPorts()): Promise<ImportedLot> {
  const { group, owner } = await ownerGroup(ports);
  const opportunity = await importedSampleLot(ports, owner, group.id);
  return { group, opportunity, owner, ports };
}

export type ImportedLot = LotOpportunity & OwnerGroup;

type LotOpportunity = { opportunity: Opportunity };

export type OwnerGroup = { group: PurchaseGroup; owner: Person; ports: Ports };

type Partner = { partner: Person };

export type PartnerGroup = OwnerGroup & Partner;

type SampleImport = { lots: ReadonlyArray<Lot>; origin: string; rejectedRowCount?: number };

type Third = { third: Person };

export type TrioGroup = PartnerGroup & Third;
