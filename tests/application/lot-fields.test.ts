import { expect, test } from 'vitest';
import { recordLotField } from '#source/application/lot-fields';
import { showLot } from '#source/application/scenario-editing';
import { ValidationError } from '#source/application/validation-error';
import { EvidenceClass } from '#source/domain/evidence';
import { LotField } from '#source/domain/lot';
import { FieldProblem } from '#source/domain/lot-evidence';
import { TaskEffect, TaskKind } from '#source/domain/tasks';
import { importedLot, importLots } from '#tests/support/lot-setup';
import { sampleLot } from '#tests/support/ports';

const MEASURED_AREA_IN_SQUARE_DECIMETERS = 4300;
const LOWER_PRICE_IN_CENTS = 7_000_000;

test('keeps a confirmed correction through later lists and shows every version', async () => {
  const { group, opportunity, owner, ports } = await importedLot();
  const { id } = opportunity;
  const corrected = await recordLotField(ports, owner, id, {
    evidence: { evidenceClass: EvidenceClass.CONFIRMED, source: ' Property record ' },
    field: LotField.PRIVATE_AREA,
    value: MEASURED_AREA_IN_SQUARE_DECIMETERS,
  });
  expect(corrected.lot.privateAreaInSquareDecimeters).toBe(MEASURED_AREA_IN_SQUARE_DECIMETERS);
  await importLots(ports, owner, group.id, { lots: [sampleLot()], origin: 'second.csv' });
  await importLots(ports, owner, group.id, {
    lots: [sampleLot({ priceInCents: LOWER_PRICE_IN_CENTS })],
    origin: 'third.csv',
  });
  const view = await showLot(ports, owner, id);
  expect(view.opportunity.lot).toMatchObject({
    priceInCents: LOWER_PRICE_IN_CENTS,
    privateAreaInSquareDecimeters: MEASURED_AREA_IN_SQUARE_DECIMETERS,
  });
  const area = view.analysis.fields.find((entry) => entry.field === LotField.PRIVATE_AREA);
  expect(area?.current).toMatchObject({
    authorName: owner.displayName,
    evidence: { evidenceClass: EvidenceClass.CONFIRMED, source: 'Property record' },
  });
  expect(area?.history.map((version) => version.value)).toStrictEqual([
    sampleLot().privateAreaInSquareDecimeters,
    MEASURED_AREA_IN_SQUARE_DECIMETERS,
  ]);
  const price = view.analysis.fields.find((entry) => entry.field === LotField.PRICE);
  expect(price?.current).toMatchObject({
    evidence: { evidenceClass: EvidenceClass.REPORTED, source: 'third.csv' },
    value: LOWER_PRICE_IN_CENTS,
  });
  await expect(
    recordLotField(ports, owner, id, {
      evidence: { evidenceClass: EvidenceClass.HYPOTHESIS, source: '' },
      field: LotField.PRICE,
      value: null,
    }),
  ).rejects.toStrictEqual(new ValidationError([FieldProblem.CLASS_WITHOUT_VALUE]));
});

test('never lets a later list overwrite a confirmed value and asks the group to settle it', async () => {
  const { group, opportunity, owner, ports } = await importedLot();
  const { id } = opportunity;
  const confirmedPrice = sampleLot().priceInCents;
  await recordLotField(ports, owner, id, {
    evidence: { evidenceClass: EvidenceClass.CONFIRMED, source: 'Auction notice' },
    field: LotField.PRICE,
    value: confirmedPrice,
  });
  await importLots(ports, owner, group.id, {
    lots: [sampleLot({ priceInCents: LOWER_PRICE_IN_CENTS })],
    origin: 'second.csv',
  });
  const contradicted = await showLot(ports, owner, id);
  expect(contradicted.opportunity.lot.priceInCents).toBe(confirmedPrice);
  expect(contradicted.analysis.tasks).toContainEqual({
    effects: [TaskEffect.READY_TO_BID, TaskEffect.EVIDENCE],
    isCritical: true,
    kind: TaskKind.RESOLVE_SOURCE_CONFLICT,
    subject: LotField.PRICE,
    suggestedPersonId: owner.id,
  });
  await recordLotField(ports, owner, id, {
    evidence: {
      evidenceClass: EvidenceClass.CONFIRMED,
      source: 'Second auction stage of the notice',
    },
    field: LotField.PRICE,
    value: LOWER_PRICE_IN_CENTS,
  });
  const settled = await showLot(ports, owner, id);
  expect(settled.opportunity.lot.priceInCents).toBe(LOWER_PRICE_IN_CENTS);
  expect(settled.analysis.tasks.map((task) => task.kind)).not.toContain(
    TaskKind.RESOLVE_SOURCE_CONFLICT,
  );
});
