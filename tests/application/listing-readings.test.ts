import { expect, test } from 'vitest';
import type { Ports } from '#source/application/ports';
import type { Person } from '#source/application/stored-records';
import { readListing } from '#source/application/listing-readings';
import { ValidationError } from '#source/application/validation-error';
import { ListingField, ListingReadingResultStatus } from '#source/domain/listing-reading';
import { ownerGroup } from '#tests/support/lot-setup';
import { testPorts } from '#tests/support/ports';

const PAGE_TEXT = 'Apartamento com 2 quartos. Valor de Avaliação: R$ 150.000,00';

async function owned(pageText: string | null): Promise<Setup> {
  const ports = {
    ...testPorts(),
    listingPages: { text: (): Promise<string | null> => Promise.resolve(pageText) },
  };
  const { group, owner } = await ownerGroup(ports);
  return { groupId: group.id, owner, ports };
}

test('reads a public link and suggests the values it found', async () => {
  const { groupId, owner, ports } = await owned(PAGE_TEXT);
  const reading = await readListing(ports, owner, groupId, {
    link: 'https://www.lancese.com.br/item/59530/detalhes',
    text: '',
  });
  expect(reading.resultStatus).toBe(ListingReadingResultStatus.READ);
  expect(reading.suggestions.map((entry) => entry.field)).toContain(ListingField.BEDROOMS);
});

test('tells a page that did not open from a page without values', async () => {
  const failed = await owned(null);
  await expect(
    readListing(failed.ports, failed.owner, failed.groupId, { link: 'https://a.test/x', text: '' }),
  ).resolves.toStrictEqual({ resultStatus: ListingReadingResultStatus.FAILED, suggestions: [] });
  const empty = await owned('Página inicial');
  await expect(
    readListing(empty.ports, empty.owner, empty.groupId, { link: 'https://a.test/x', text: '' }),
  ).resolves.toStrictEqual({ resultStatus: ListingReadingResultStatus.EMPTY, suggestions: [] });
});

test('reads pasted text without the link and refuses private or broken links', async () => {
  const { groupId, owner, ports } = await owned(null);
  const pasted = await readListing(ports, owner, groupId, { link: '', text: PAGE_TEXT });
  expect(pasted.resultStatus).toBe(ListingReadingResultStatus.READ);
  for (const link of [
    'http://localhost:8787/x',
    'http://192.168.0.1/',
    'ftp://a.test/x',
    'texto',
  ]) {
    await expect(readListing(ports, owner, groupId, { link, text: '' })).rejects.toStrictEqual(
      new ValidationError(['link']),
    );
  }
});

type Setup = { groupId: string; owner: Person; ports: Ports };
