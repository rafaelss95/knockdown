import { expect, test } from "vitest";
import { recordLotField } from "#source/application/lot-fields.ts";
import { importLots } from "#source/application/opportunities.ts";
import { showLot } from "#source/application/scenario-editing.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { EvidenceClass } from "#source/domain/evidence.ts";
import { FieldProblem } from "#source/domain/lot-evidence.ts";
import { LotField } from "#source/domain/lot.ts";
import { groupWithPeople, sampleLot, testPorts } from "#tests/support/ports.ts";

const MEASURED_AREA_IN_SQUARE_DECIMETERS = 4300;
const LOWER_PRICE_IN_CENTS = 7_000_000;

test("keeps a confirmed correction through later lists and shows every version", async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ["owner@example.test"]);
  const [owner] = people;
  if (owner == null) {
    return;
  }
  await importLots(ports, owner, group.id, [sampleLot()], "first.csv");
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  const id = opportunity?.id ?? "";
  const corrected = await recordLotField(
    ports,
    owner,
    id,
    LotField.PRIVATE_AREA,
    MEASURED_AREA_IN_SQUARE_DECIMETERS,
    { evidenceClass: EvidenceClass.CONFIRMED, source: " Property record " },
  );
  expect(corrected.lot.privateAreaInSquareDecimeters).toBe(MEASURED_AREA_IN_SQUARE_DECIMETERS);
  await importLots(ports, owner, group.id, [sampleLot()], "second.csv");
  await importLots(
    ports,
    owner,
    group.id,
    [sampleLot({ priceInCents: LOWER_PRICE_IN_CENTS })],
    "third.csv",
  );
  const view = await showLot(ports, owner, id, null);
  expect(view.opportunity.lot).toMatchObject({
    priceInCents: LOWER_PRICE_IN_CENTS,
    privateAreaInSquareDecimeters: MEASURED_AREA_IN_SQUARE_DECIMETERS,
  });
  const area = view.fields.find((entry) => entry.field === LotField.PRIVATE_AREA);
  expect(area?.current).toMatchObject({
    authorName: owner.displayName,
    evidence: { evidenceClass: EvidenceClass.CONFIRMED, source: "Property record" },
  });
  expect(area?.history.map((version) => version.value)).toEqual([
    sampleLot().privateAreaInSquareDecimeters,
    MEASURED_AREA_IN_SQUARE_DECIMETERS,
  ]);
  const price = view.fields.find((entry) => entry.field === LotField.PRICE);
  expect(price?.current).toMatchObject({
    evidence: { evidenceClass: EvidenceClass.REPORTED, source: "third.csv" },
    value: LOWER_PRICE_IN_CENTS,
  });
  await expect(
    recordLotField(ports, owner, id, LotField.PRICE, null, {
      evidenceClass: EvidenceClass.HYPOTHESIS,
      source: "",
    }),
  ).rejects.toThrow(new ValidationError([FieldProblem.CLASS_WITHOUT_VALUE]));
});
