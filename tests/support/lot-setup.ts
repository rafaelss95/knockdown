import type { Opportunity, Person, Ports, PurchaseGroup } from '#source/application/ports';
import { importLots } from '#source/application/list-import';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports';

export async function importedSampleLot(
  ports: Ports,
  person: Person,
  groupId: string,
  fileName = 'list.csv',
): Promise<Opportunity> {
  await importLots(ports, person, groupId, [sampleLot()], fileName);
  const [opportunity] = await ports.opportunities.forGroup(groupId);
  if (opportunity == null) {
    throw new RangeError('the import creates one lot');
  }
  return opportunity;
}

export async function ownerGroup(ports: Ports = testPorts()): Promise<OwnerGroup> {
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    throw new RangeError('missing owner');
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
    throw new RangeError('the group needs two people');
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
    throw new RangeError('the group needs three people');
  }
  return { group, owner, partner, ports, third };
}

export async function importedLot(
  ports: Ports = testPorts(),
  fileName = 'list.csv',
): Promise<ImportedLot> {
  const { group, owner } = await ownerGroup(ports);
  const opportunity = await importedSampleLot(ports, owner, group.id, fileName);
  return { group, opportunity, owner, ports };
}

export type ImportedLot = LotOpportunity & OwnerGroup;

type LotOpportunity = { readonly opportunity: Opportunity };

type Partner = { readonly partner: Person };

type Third = { readonly third: Person };

export type OwnerGroup = {
  readonly group: PurchaseGroup;
  readonly owner: Person;
  readonly ports: Ports;
};

export type PartnerGroup = OwnerGroup & Partner;

export type TrioGroup = PartnerGroup & Third;
