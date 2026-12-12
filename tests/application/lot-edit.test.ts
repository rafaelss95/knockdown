import { expect, test } from 'vitest';
import type { Person, Ports } from '#source/application/ports';
import type { Lot } from '#source/domain/lot';
import type { LotEdit } from '#source/domain/lot-edit';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { importLots } from '#source/application/list-import';
import { createOpportunity, editLot } from '#source/application/opportunities';
import { signIn } from '#source/application/people';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind } from '#source/domain/activity';
import { SaleType } from '#source/domain/diligence';
import { ListingField } from '#source/domain/listing-reading';
import { LotField, LotSource, PropertyKind } from '#source/domain/lot';
import { LotEditProblem, lockedLotFields } from '#source/domain/lot-edit';
import { thirdNeighborhood } from '#tests/support/fake';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports';

const NEW_PRICE_IN_CENTS = 8_200_000;
const NEW_AREA_IN_SQUARE_DECIMETERS = 4425;
const links = { noticeLink: '', propertyRecordLink: '' };

function editOf(lot: Lot): LotEdit {
  return {
    address: lot.address,
    appraisalValueInCents: lot.appraisalValueInCents,
    bathroomCount: lot.bathroomCount,
    bedroomCount: lot.bedroomCount,
    city: lot.city ?? '',
    description: lot.description,
    floorNumber: lot.floorNumber,
    kind: lot.kind,
    link: lot.link,
    neighborhood: lot.neighborhood,
    parkingSpaceCount: lot.parkingSpaceCount,
    priceInCents: lot.priceInCents,
    privateAreaInSquareDecimeters: lot.privateAreaInSquareDecimeters,
    recordNumber: lot.recordNumber,
    saleType: lot.saleType,
    state: lot.state,
    totalAreaInSquareDecimeters: lot.totalAreaInSquareDecimeters,
  };
}

async function setup(): Promise<EditSetup> {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    throw new RangeError('the group needs an owner');
  }
  return { groupId: group.id, owner, ports };
}

test('edits every part of a lot registered by hand and records who changed what', async () => {
  const { groupId, owner, ports } = await setup();
  const manual = sampleLot({
    bathroomCount: null,
    kind: PropertyKind.UNIDENTIFIED,
    source: LotSource.MANUAL,
    sourceIdentifier: 'manual-1',
  });
  const created = await createOpportunity(ports, owner, groupId, manual, links);
  expect(lockedLotFields(created.lot)).toEqual([]);
  const edited = await editLot(ports, owner, created.id, {
    ...editOf(manual),
    address: 'Rua Fictícia, 10',
    bathroomCount: 1,
    city: '',
    kind: PropertyKind.APARTMENT,
    link: 'https://example.test/lote/0231',
    neighborhood: thirdNeighborhood,
    priceInCents: NEW_PRICE_IN_CENTS,
    saleType: SaleType.JUDICIAL,
  });
  expect(edited.lot).toMatchObject({
    address: 'Rua Fictícia, 10',
    bathroomCount: 1,
    city: null,
    kind: PropertyKind.APARTMENT,
    link: 'https://example.test/lote/0231',
    priceInCents: NEW_PRICE_IN_CENTS,
    saleType: SaleType.JUDICIAL,
  });
  const versions = await ports.opportunities.versions(created.id);
  expect(versions.at(-1)).toMatchObject({
    changedFields: [LotField.BATHROOMS, LotField.PRICE, LotField.SALE_TYPE],
    origin: 'edit',
  });
  await expect(
    ports.activities.latest(created.id, ActivityKind.LOT_CHANGED),
  ).resolves.toMatchObject({
    createdBy: owner.id,
    detail: {
      edited: [
        ListingField.ADDRESS,
        ListingField.BATHROOMS,
        ListingField.CITY,
        ListingField.KIND,
        ListingField.NEIGHBORHOOD,
        ListingField.PRICE,
        ListingField.SALE_TYPE,
      ].join(' '),
      origin: 'edit',
    },
    isAutomatic: false,
  });
  const unchanged = await editLot(ports, owner, created.id, {
    ...editOf(edited.lot),
    kind: null,
  });
  expect(unchanged.updatedAt).toBe(edited.updatedAt);
  await expect(ports.opportunities.versions(created.id)).resolves.toHaveLength(versions.length);
});

test('keeps what came from the CAIXA list and lets a member fill what it left empty', async () => {
  const { groupId, owner, ports } = await setup();
  await importLots(
    ports,
    owner,
    groupId,
    [sampleLot({ bathroomCount: null, privateAreaInSquareDecimeters: null })],
    'list.csv',
  );
  const [imported] = await ports.opportunities.forGroup(groupId);
  if (imported == null) {
    throw new RangeError('missing lot');
  }
  const locked = lockedLotFields(imported.lot);
  expect(locked).toContain(ListingField.PRICE);
  expect(locked).not.toContain(ListingField.BATHROOMS);
  expect(locked).not.toContain(ListingField.PRIVATE_AREA);
  const edit = editOf(imported.lot);
  const lockedError = new ValidationError([LotEditProblem.LOCKED]);
  await expect(
    editLot(ports, owner, imported.id, { ...edit, priceInCents: NEW_PRICE_IN_CENTS }),
  ).rejects.toEqual(lockedError);
  await expect(
    editLot(ports, owner, imported.id, { ...edit, link: 'https://example.test/other' }),
  ).rejects.toEqual(lockedError);
  const filled = await editLot(ports, owner, imported.id, {
    ...edit,
    bathroomCount: 1,
    privateAreaInSquareDecimeters: NEW_AREA_IN_SQUARE_DECIMETERS,
  });
  expect(filled.lot).toMatchObject({
    bathroomCount: 1,
    priceInCents: imported.lot.priceInCents,
    privateAreaInSquareDecimeters: NEW_AREA_IN_SQUARE_DECIMETERS,
  });
  expect(lockedLotFields(filled.lot)).toContain(ListingField.BATHROOMS);
});

test('hides the edit of a lot from people outside its group', async () => {
  const { groupId, owner, ports } = await setup();
  const created = await createOpportunity(
    ports,
    owner,
    groupId,
    sampleLot({ source: LotSource.MANUAL }),
    links,
  );
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(editLot(ports, stranger, created.id, editOf(created.lot))).rejects.toThrow(
    AbsentResourceError,
  );
});

type EditSetup = {
  groupId: string;
  owner: Person;
  ports: Ports;
};
