import type { Database } from '#source/adapters/database/database.ts';
import type { Person, Ports, PurchaseGroup } from '#source/application/ports.ts';
import type { Lot } from '#source/domain/lot.ts';
import { databasePorts } from '#source/adapters/database/ports.ts';
import { createGroup, signIn } from '#source/application/people.ts';
import { SaleType } from '#source/domain/diligence.ts';
import { GroupRole } from '#source/domain/group.ts';
import { LotSource, PropertyKind } from '#source/domain/lot.ts';
import { sqliteDatabase } from '#tests/support/sqlite-database.ts';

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
  );
}

export function sampleLot(overrides: Partial<Lot> = {}): Lot {
  return {
    address: 'Rua Exemplo, 100, Apto 201',
    appraisalValueInCents: SAMPLE_APPRAISAL_IN_CENTS,
    bathroomCount: null,
    bedroomCount: 2,
    city: 'Aracaju',
    description: 'Apartment with two bedrooms',
    discountInBasisPoints: SAMPLE_DISCOUNT_IN_BASIS_POINTS,
    floorNumber: 2,
    hasElevator: null,
    kind: PropertyKind.APARTMENT,
    link: 'https://venda-imoveis.caixa.gov.br/sistema/detalhe-imovel.asp?hdnimovel=8444411404840',
    neighborhood: 'Jabotiana',
    parkingSpaceCount: 1,
    photoLink: null,
    priceInCents: SAMPLE_PRICE_IN_CENTS,
    privateAreaInSquareDecimeters: SAMPLE_PRIVATE_AREA_IN_SQUARE_DECIMETERS,
    recordNumber: '',
    saleType: SaleType.EXTRAJUDICIAL,
    source: LotSource.CAIXA,
    sourceIdentifier: '8444411404840',
    state: 'SE',
    totalAreaInSquareDecimeters: null,
    ...overrides,
  };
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
  const group = await createGroup(ports, owner, 'Partners');
  for (const person of people.slice(1)) {
    await ports.groups.addMember(group.id, person.id, ports.clock(), GroupRole.PARTNER);
  }
  return { group, people };
}

export type GroupSetup = {
  group: PurchaseGroup;
  people: readonly Person[];
};
