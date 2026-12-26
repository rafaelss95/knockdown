import { expect, test } from 'vitest';
import {
  listSearchesOf,
  removeListSearch,
  saveListSearch,
} from '#source/application/list-searches';
import { ValidationError } from '#source/application/validation-error';
import { ListSearchProblem } from '#source/domain/list-search';
import { SAMPLE_CITY } from '#tests/support/fake';
import { ownerGroup, partnerGroup } from '#tests/support/lot-setup';
import { required } from '#tests/support/required';

const SAVED_COUNT = 2;

test('keeps each person searches apart and replaces one saved again with the same name', async () => {
  const { group, owner, partner, ports } = await partnerGroup();
  await saveListSearch(ports, owner, group.id, { name: ' Casas ', query: 'kind=house' });
  await saveListSearch(ports, owner, group.id, { name: 'Terrenos', query: 'kind=land' });
  const replaced = await saveListSearch(ports, owner, group.id, {
    name: 'Casas',
    query: `kind=house&city=${SAMPLE_CITY}`,
  });
  expect(replaced.map((stored) => [stored.search.name, stored.search.query])).toStrictEqual([
    ['Casas', `kind=house&city=${SAMPLE_CITY}`],
    ['Terrenos', 'kind=land'],
  ]);
  await expect(listSearchesOf(ports, partner, group.id)).resolves.toStrictEqual([]);
  const [houses] = replaced;
  await removeListSearch(ports, partner, group.id, required(houses?.id));
  await expect(listSearchesOf(ports, owner, group.id)).resolves.toHaveLength(SAVED_COUNT);
  const left = await removeListSearch(ports, owner, group.id, required(houses?.id));
  expect(left.map((stored) => stored.search.name)).toStrictEqual(['Terrenos']);
});

test('refuses a search without a name', async () => {
  const { group, owner, ports } = await ownerGroup();
  await expect(
    saveListSearch(ports, owner, group.id, { name: '  ', query: '' }),
  ).rejects.toStrictEqual(new ValidationError([ListSearchProblem.NAME]));
});
