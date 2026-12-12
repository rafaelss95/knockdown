import { faker } from '@faker-js/faker/locale/pt_BR';

const SEED = 95;
const usedValues = new Set<string>();

faker.seed(SEED);

export const coastCity = fakeCity();
export const exampleGroupName = fakeGroupName();
export const familyGroupName = fakeGroupName();
export const nearbyCity = fakeCity();
export const otherCity = fakeCity();
export const otherNeighborhood = fakeNeighborhood();
export const otherStreetAddress = fakeAddress();
export const partnersGroupName = fakeGroupName();
export const sampleCity = fakeCity();
export const sampleFirstName = fakeFirstName();
export const sampleGroupName = fakeGroupName();
export const sampleNeighborhood = fakeNeighborhood();
export const sampleStreetAddress = fakeAddress();
export const thirdNeighborhood = fakeNeighborhood();

export function fakeAddress(): string {
  return `${faker.location.street()}, ${faker.location.buildingNumber()}`;
}

export function fakeAddresses(count: number): readonly string[] {
  return Array.from({ length: count }, (_, index) => `${fakeAddress()}-${String(index + 1)}`);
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
  const words = faker.lorem.words({ max: 2, min: 1 });
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

function fakeNeighborhood(): string {
  return unique(() => `Vila ${faker.person.lastName()}`);
}

export function fakePersonName(): string {
  return `${faker.person.firstName()} ${faker.person.lastName()}`;
}

export function fakeSource(): string {
  return faker.lorem.words({ max: 3, min: 1 });
}

export function containing(text: string): (name: string) => boolean {
  return (name) => name.includes(text);
}

function unique(generate: () => string): string {
  let value = generate();
  while (usedValues.has(value)) {
    value = generate();
  }
  usedValues.add(value);
  return value;
}
