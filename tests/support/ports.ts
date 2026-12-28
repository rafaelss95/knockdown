import type { Database } from '#source/adapters/database/database';
import type { Ports } from '#source/application/ports';
import type { Person, PurchaseGroup } from '#source/application/stored-records';
import type { Lot } from '#source/domain/lot';
import { databasePorts } from '#source/adapters/database/ports';
import { silentNotifier } from '#source/adapters/email/notifier';
import { createGroup, signIn } from '#source/application/people';
import { SaleType } from '#source/domain/diligence';
import { GroupRole } from '#source/domain/group';
import { LotSource, PropertyKind } from '#source/domain/lot';
import {
  fakeAddress,
  fakeDescription,
  SAMPLE_CITY,
  SAMPLE_GROUP_NAME,
  SAMPLE_NEIGHBORHOOD,
} from '#tests/support/fake';
import { sqliteDatabase } from '#tests/support/sqlite-database';

export const SAMPLE_ADDRESS = fakeAddress();
const SAMPLE_DESCRIPTION = fakeDescription();
const START_IN_MILLISECONDS = Date.parse('2026-12-09T09:00:00.000Z');
const SECOND_IN_MILLISECONDS = 1000;

export function testPorts(database: Database = sqliteDatabase()): Ports {
  const ports = restrictedPorts([], database);
  return {
    ...ports,
    accessEmails: { ...ports.accessEmails, isListed: () => Promise.resolve(true) },
  };
}

export function restrictedPorts(
  accessAdministrators: ReadonlyArray<string>,
  database: Database = sqliteDatabase(),
): Ports {
  let tick = 0;
  let sequence = 0;
  return databasePorts(database, {
    accessAdministrators,
    clock: () => {
      tick += 1;
      return new Date(START_IN_MILLISECONDS + tick * SECOND_IN_MILLISECONDS).toISOString();
    },
    identifiers: () => {
      sequence += 1;
      return `id-${String(sequence)}`;
    },
    listProbe: { check: () => Promise.resolve({ httpStatus: 0, isAvailable: false }) },
    listingPages: { text: () => Promise.resolve(null) },
    notifier: silentNotifier(),
    places: { address: () => Promise.resolve(null), cities: () => Promise.resolve([]) },
  });
}

export function sampleLot(overrides: Partial<Lot> = {}): Lot {
  return {
    address: SAMPLE_ADDRESS,
    appraisalValueInCents: 13_093_000,
    bathroomCount: null,
    bedroomCount: 2,
    city: SAMPLE_CITY,
    description: SAMPLE_DESCRIPTION,
    discountInBasisPoints: 4000,
    floorNumber: 2,
    hasElevator: null,
    kind: PropertyKind.APARTMENT,
    link: 'https://venda-imoveis.caixa.gov.br/sistema/detalhe-imovel.asp?hdnimovel=1000000000001',
    neighborhood: SAMPLE_NEIGHBORHOOD,
    parkingSpaceCount: 1,
    photoLink: null,
    priceInCents: 7_855_678,
    privateAreaInSquareDecimeters: 4425,
    recordNumber: '',
    saleType: SaleType.EXTRAJUDICIAL,
    source: LotSource.CAIXA,
    sourceIdentifier: '1000000000001',
    state: 'TO',
    totalAreaInSquareDecimeters: null,
    ...overrides,
  };
}

export function numberedLots(count: number, overrides: Partial<Lot> = {}): ReadonlyArray<Lot> {
  return Array.from({ length: count }, (_item, index) =>
    sampleLot({ ...overrides, sourceIdentifier: `lot-${String(index)}` }),
  );
}

export function addressedLots(addresses: ReadonlyArray<string>): ReadonlyArray<Lot> {
  return addresses.map((address, index) =>
    sampleLot({ address, sourceIdentifier: `lot-${String(index)}` }),
  );
}

export async function groupWithPeople(
  ports: Ports,
  emails: ReadonlyArray<string>,
): Promise<GroupSetup> {
  const people: Person[] = [];
  for (const email of emails) {
    people.push(await signIn(ports, email));
  }
  const [owner] = people;
  if (owner == null) {
    throw new RangeError('A group needs an owner.');
  }
  const group = await createGroup(ports, owner, SAMPLE_GROUP_NAME);
  for (const person of people.slice(1)) {
    await ports.groups.addMember(group.id, person.id, GroupRole.PARTNER, {
      at: ports.clock(),
      by: owner.id,
    });
  }
  return { group, people };
}

export type GroupSetup = { group: PurchaseGroup; people: ReadonlyArray<Person> };
