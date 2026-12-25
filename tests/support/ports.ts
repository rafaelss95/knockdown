import type { Database } from '#source/adapters/database/database';
import type { Person, Ports, PurchaseGroup } from '#source/application/ports';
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
  sampleCity,
  sampleGroupName,
  sampleNeighborhood,
} from '#tests/support/fake';
import { sqliteDatabase } from '#tests/support/sqlite-database';

export const sampleAddress = fakeAddress();
const sampleDescription = fakeDescription();
const START_IN_MILLISECONDS = Date.parse('2026-12-09T09:00:00.000Z');
const SECOND_IN_MILLISECONDS = 1000;
const SAMPLE_PRICE_IN_CENTS = 7_855_678;
const SAMPLE_APPRAISAL_IN_CENTS = 13_093_000;
const SAMPLE_DISCOUNT_IN_BASIS_POINTS = 4000;
const SAMPLE_PRIVATE_AREA_IN_SQUARE_DECIMETERS = 4425;

export function testPorts(database: Database = sqliteDatabase()): Ports {
  let tick = 0;
  let sequence = 0;
  return databasePorts(
    database,
    () => {
      tick += 1;
      return new Date(START_IN_MILLISECONDS + tick * SECOND_IN_MILLISECONDS).toISOString();
    },
    () => {
      sequence += 1;
      return `id-${String(sequence)}`;
    },
    silentNotifier(),
    { check: async () => ({ httpStatus: 0, isAvailable: false }) },
    { text: async () => null },
    { address: async () => null, cities: async () => [] },
  );
}

export function sampleLot(overrides: Partial<Lot> = {}): Lot {
  return {
    address: sampleAddress,
    appraisalValueInCents: SAMPLE_APPRAISAL_IN_CENTS,
    bathroomCount: null,
    bedroomCount: 2,
    city: sampleCity,
    description: sampleDescription,
    discountInBasisPoints: SAMPLE_DISCOUNT_IN_BASIS_POINTS,
    floorNumber: 2,
    hasElevator: null,
    kind: PropertyKind.APARTMENT,
    link: 'https://venda-imoveis.caixa.gov.br/sistema/detalhe-imovel.asp?hdnimovel=1000000000001',
    neighborhood: sampleNeighborhood,
    parkingSpaceCount: 1,
    photoLink: null,
    priceInCents: SAMPLE_PRICE_IN_CENTS,
    privateAreaInSquareDecimeters: SAMPLE_PRIVATE_AREA_IN_SQUARE_DECIMETERS,
    recordNumber: '',
    saleType: SaleType.EXTRAJUDICIAL,
    source: LotSource.CAIXA,
    sourceIdentifier: '1000000000001',
    state: 'TO',
    totalAreaInSquareDecimeters: null,
    ...overrides,
  };
}

export function numberedLots(count: number, overrides: Partial<Lot> = {}): readonly Lot[] {
  return Array.from({ length: count }, (_, index) =>
    sampleLot({ ...overrides, sourceIdentifier: `lot-${String(index)}` }),
  );
}

export function addressedLots(addresses: readonly string[]): readonly Lot[] {
  return addresses.map((address, index) =>
    sampleLot({ address, sourceIdentifier: `lot-${String(index)}` }),
  );
}

export async function groupWithPeople(
  ports: Ports,
  emails: readonly string[],
): Promise<GroupSetup> {
  const people: Person[] = [];
  for (const email of emails) {
    people.push(await signIn(ports, email));
  }
  const [owner] = people;
  if (owner == null) {
    throw new RangeError('a group needs an owner');
  }
  const group = await createGroup(ports, owner, sampleGroupName);
  for (const person of people.slice(1)) {
    await ports.groups.addMember(group.id, person.id, GroupRole.PARTNER, {
      at: ports.clock(),
      by: owner.id,
    });
  }
  return { group, people };
}

export type GroupSetup = { group: PurchaseGroup; people: readonly Person[] };
