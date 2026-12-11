import { faker } from '@faker-js/faker/locale/pt_BR';

const SEED = 95;

faker.seed(SEED);

export function fakeAddress(): string {
  return `${faker.location.street()}, ${faker.location.buildingNumber()}`;
}

export function fakeAddresses(count: number): readonly string[] {
  return Array.from({ length: count }, (_, index) => `${fakeAddress()}-${String(index + 1)}`);
}

export function fakeCompany(): string {
  return faker.company.name();
}

export function fakeDescription(): string {
  return faker.lorem.sentence();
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
