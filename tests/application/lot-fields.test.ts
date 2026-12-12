import { expect, test } from 'vitest';
import { importLots } from '#source/application/list-import';
import { recordLotField } from '#source/application/lot-fields';
import { showLot } from '#source/application/scenario-editing';
import { ValidationError } from '#source/application/validation-error';
import { EvidenceClass } from '#source/domain/evidence';
import { LotField } from '#source/domain/lot';
import { FieldProblem } from '#source/domain/lot-evidence';
import { TaskEffect, TaskKind } from '#source/domain/tasks';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports';

const MEASURED_AREA_IN_SQUARE_DECIMETERS = 4300;
const LOWER_PRICE_IN_CENTS = 7_000_000;

test('keeps a confirmed correction through later lists and shows every version', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    return;
  }
  await importLots(ports, owner, group.id, [sampleLot()], 'first.csv');
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  const id = opportunity?.id ?? '';
  const corrected = await recordLotField(
    ports,
    owner,
    id,
    LotField.PRIVATE_AREA,
    MEASURED_AREA_IN_SQUARE_DECIMETERS,
    { evidenceClass: EvidenceClass.CONFIRMED, source: ' Property record ' },
  );
  expect(corrected.lot.privateAreaInSquareDecimeters).toBe(MEASURED_AREA_IN_SQUARE_DECIMETERS);
  await importLots(ports, owner, group.id, [sampleLot()], 'second.csv');
  await importLots(
    ports,
    owner,
    group.id,
    [sampleLot({ priceInCents: LOWER_PRICE_IN_CENTS })],
    'third.csv',
  );
  const view = await showLot(ports, owner, id, null);
  expect(view.opportunity.lot).toMatchObject({
    priceInCents: LOWER_PRICE_IN_CENTS,
    privateAreaInSquareDecimeters: MEASURED_AREA_IN_SQUARE_DECIMETERS,
  });
  const area = view.fields.find((entry) => entry.field === LotField.PRIVATE_AREA);
  expect(area?.current).toMatchObject({
    authorName: owner.displayName,
    evidence: { evidenceClass: EvidenceClass.CONFIRMED, source: 'Property record' },
  });
  expect(area?.history.map((version) => version.value)).toEqual([
    sampleLot().privateAreaInSquareDecimeters,
    MEASURED_AREA_IN_SQUARE_DECIMETERS,
  ]);
  const price = view.fields.find((entry) => entry.field === LotField.PRICE);
  expect(price?.current).toMatchObject({
    evidence: { evidenceClass: EvidenceClass.REPORTED, source: 'third.csv' },
    value: LOWER_PRICE_IN_CENTS,
  });
  await expect(
    recordLotField(ports, owner, id, LotField.PRICE, null, {
      evidenceClass: EvidenceClass.HYPOTHESIS,
      source: '',
    }),
  ).rejects.toThrow(new ValidationError([FieldProblem.CLASS_WITHOUT_VALUE]));
});

test('never lets a later list overwrite a confirmed value and asks the group to settle it', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    return;
  }
  await importLots(ports, owner, group.id, [sampleLot()], 'first.csv');
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  const id = opportunity?.id ?? '';
  const confirmedPrice = sampleLot().priceInCents;
  await recordLotField(ports, owner, id, LotField.PRICE, confirmedPrice, {
    evidenceClass: EvidenceClass.CONFIRMED,
    source: 'Auction notice',
  });
  await importLots(
    ports,
    owner,
    group.id,
    [sampleLot({ priceInCents: LOWER_PRICE_IN_CENTS })],
    'second.csv',
  );
  const contradicted = await showLot(ports, owner, id, null);
  expect(contradicted.opportunity.lot.priceInCents).toBe(confirmedPrice);
  expect(contradicted.analysis.tasks).toContainEqual({
    effects: [TaskEffect.READY_TO_BID, TaskEffect.EVIDENCE],
    isCritical: true,
    kind: TaskKind.RESOLVE_SOURCE_CONFLICT,
    subject: LotField.PRICE,
    suggestedPersonId: owner.id,
  });
  await recordLotField(ports, owner, id, LotField.PRICE, LOWER_PRICE_IN_CENTS, {
    evidenceClass: EvidenceClass.CONFIRMED,
    source: 'Second auction stage of the notice',
  });
  const settled = await showLot(ports, owner, id, null);
  expect(settled.opportunity.lot.priceInCents).toBe(LOWER_PRICE_IN_CENTS);
  expect(settled.analysis.tasks.map((task) => task.kind)).not.toContain(
    TaskKind.RESOLVE_SOURCE_CONFLICT,
  );
});
