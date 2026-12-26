import { base, en, Faker, pt_BR as brazilianPortuguese } from '@faker-js/faker';

const LABEL_WORD_COUNT = 2;
const faker = new Faker({ locale: [brazilianPortuguese, en, base], seed: 95 });
const usedValues = new Set<string>();
export const COAST_CITY = fakeCity();
export const EXAMPLE_GROUP_NAME = fakeGroupName();
export const FAMILY_GROUP_NAME = fakeGroupName();
export const NEARBY_CITY = fakeCity();
export const OTHER_CITY = fakeCity();
export const OTHER_NEIGHBORHOOD = fakeNeighborhood();
export const OTHER_STREET_ADDRESS = fakeAddress();
export const PARTNERS_GROUP_NAME = fakeGroupName();
export const SAMPLE_CITY = fakeCity();
export const SAMPLE_FIRST_NAME = fakeFirstName();
export const SAMPLE_GROUP_NAME = fakeGroupName();
export const SAMPLE_NEIGHBORHOOD = fakeNeighborhood();
export const SAMPLE_STREET_ADDRESS = fakeAddress();
export const THIRD_NEIGHBORHOOD = fakeNeighborhood();

export function fakeAddress(): string {
  return `${faker.location.street()}, ${faker.location.buildingNumber()}`;
}

export function fakeAddresses(count: number): ReadonlyArray<string> {
  return Array.from({ length: count }, (_item, index) => `${fakeAddress()}-${String(index + 1)}`);
}

function fakeCity(): string {
  return unique(() => faker.location.city());
}

export function fakeCompany(): string {
  return faker.company.name();
}

export function fakeDescription(): string {
  return faker.lorem.sentence();
}

function fakeFirstName(): string {
  return unique(() => faker.person.firstName());
}

function fakeGroupName(): string {
  return unique(() => `Grupo ${faker.person.lastName()}`);
}

export function fakeLabel(): string {
  const words = faker.lorem.words(LABEL_WORD_COUNT);
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

function fakeNeighborhood(): string {
  return unique(() => `Vila ${faker.person.lastName()}`);
}

export function fakePersonName(): string {
  return `${faker.person.firstName()} ${faker.person.lastName()}`;
}

export function fakeSource(): string {
  return faker.lorem.words(LABEL_WORD_COUNT);
}

function unique(generate: () => string): string {
  let value = generate();
  while (usedValues.has(value)) {
    value = generate();
  }
  usedValues.add(value);
  return value;
}
