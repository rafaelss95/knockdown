import { expect, test } from 'vitest';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { importLots } from '#source/application/list-import';
import { lotPhoto } from '#source/application/lot-photos';
import { signIn } from '#source/application/people';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports';

const PHOTO_LINK = 'https://venda-imoveis.caixa.gov.br/fotos/F844441140484021.jpg';
const PHOTO_BYTES = new TextEncoder().encode('photo');

test('serves the photo of a lot only to the members of its group', async () => {
  const requested: string[] = [];
  const ports = {
    ...testPorts(),
    photos: {
      download: async (link: string) => {
        requested.push(link);
        return { content: PHOTO_BYTES, contentType: 'image/jpeg' };
      },
    },
  };
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    throw new RangeError('missing owner');
  }
  await importLots(ports, owner, group.id, [sampleLot({ photoLink: PHOTO_LINK })], 'list.csv');
  const [imported] = await ports.opportunities.forGroup(group.id);
  const opportunityId = imported?.id ?? '';
  await expect(lotPhoto(ports, owner, opportunityId, 0)).resolves.toEqual({
    content: PHOTO_BYTES,
    contentType: 'image/jpeg',
  });
  expect(requested).toEqual([PHOTO_LINK]);
  await expect(lotPhoto(ports, owner, opportunityId, 1)).rejects.toThrow(AbsentResourceError);
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(lotPhoto(ports, stranger, opportunityId, 0)).rejects.toThrow(AbsentResourceError);
  expect(requested).toEqual([PHOTO_LINK]);
});

test('answers missing when the photo source has nothing', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    throw new RangeError('missing owner');
  }
  await importLots(ports, owner, group.id, [sampleLot({ photoLink: PHOTO_LINK })], 'list.csv');
  const [imported] = await ports.opportunities.forGroup(group.id);
  await expect(lotPhoto(ports, owner, imported?.id ?? '', 0)).rejects.toThrow(AbsentResourceError);
});
