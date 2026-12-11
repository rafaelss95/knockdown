import { expect, test } from 'vitest';
import { readListing } from '#source/application/listing-readings.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { ListingField, ListingReadingStatus } from '#source/domain/listing-reading.ts';
import { groupWithPeople, testPorts } from '#tests/support/ports.ts';

const PAGE_TEXT = 'Apartamento com 2 quartos. Valor de Avaliação: R$ 150.000,00';

async function owned(pageText: string | null): Promise<Setup> {
  const ports = { ...testPorts(), listingPages: { text: async () => pageText } };
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    throw new RangeError('the group needs an owner');
  }
  return { groupId: group.id, owner, ports };
}

test('reads a public link and suggests the values it found', async () => {
  const { groupId, owner, ports } = await owned(PAGE_TEXT);
  const reading = await readListing(ports, owner, groupId, {
    link: 'https://www.lancese.com.br/item/59530/detalhes',
    text: '',
  });
  expect(reading.status).toBe(ListingReadingStatus.READ);
  expect(reading.suggestions.map((entry) => entry.field)).toContain(ListingField.BEDROOMS);
});

test('tells a page that did not open from a page without values', async () => {
  const failed = await owned(null);
  await expect(
    readListing(failed.ports, failed.owner, failed.groupId, { link: 'https://a.test/x', text: '' }),
  ).resolves.toEqual({ status: ListingReadingStatus.FAILED, suggestions: [] });
  const empty = await owned('Página inicial');
  await expect(
    readListing(empty.ports, empty.owner, empty.groupId, { link: 'https://a.test/x', text: '' }),
  ).resolves.toEqual({ status: ListingReadingStatus.EMPTY, suggestions: [] });
});

test('reads pasted text without the link and refuses private or broken links', async () => {
  const { groupId, owner, ports } = await owned(null);
  const pasted = await readListing(ports, owner, groupId, { link: '', text: PAGE_TEXT });
  expect(pasted.status).toBe(ListingReadingStatus.READ);
  for (const link of [
    'http://localhost:8787/x',
    'http://192.168.0.1/',
    'ftp://a.test/x',
    'texto',
  ]) {
    await expect(readListing(ports, owner, groupId, { link, text: '' })).rejects.toEqual(
      new ValidationError(['link']),
    );
  }
});

type Setup = {
  groupId: string;
  owner: Awaited<ReturnType<typeof groupWithPeople>>['people'][number];
  ports: ReturnType<typeof testPorts>;
};
