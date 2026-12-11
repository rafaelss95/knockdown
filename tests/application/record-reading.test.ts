import { expect, test } from 'vitest';
import { emptyAssumptions } from '#source/application/assumptions';
import { contractLineText } from '#source/application/cost-template';
import { importLots } from '#source/application/list-import';
import { saveAssumptions } from '#source/application/people';
import { ActivityKind } from '#source/application/ports';
import { saveRecordReading } from '#source/application/record-reading';
import { showLot } from '#source/application/scenario-editing';
import { ValidationError } from '#source/application/validation-error';
import {
  AlertWeight,
  emptyRecordReading,
  RecordAlert,
  SaleObject,
} from '#source/domain/record-reading';
import { Verdict } from '#source/domain/verdict';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports';

const CHEAP_PRICE_IN_CENTS = 3_000_000;
const BALANCE_IN_CENTS = 2_500_000;
const TARGET_IN_BASIS_POINTS = 1000;

test('saves the reading, flags the risk, and adds the contract balance as a cost', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    return;
  }
  await saveAssumptions(ports, owner, group.id, {
    ...emptyAssumptions(),
    targetReturnInBasisPoints: TARGET_IN_BASIS_POINTS,
  });
  await importLots(
    ports,
    owner,
    group.id,
    [sampleLot({ priceInCents: CHEAP_PRICE_IN_CENTS })],
    'list.csv',
  );
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  const id = opportunity?.id ?? '';
  const before = await showLot(ports, owner, id, null);
  expect(before.analysis.judgment.verdict).toBe(Verdict.WORTHWHILE);
  expect(before.analysis.recordAlerts.map((entry) => entry.weight)).not.toContain(
    AlertWeight.BLOCKING,
  );
  await saveRecordReading(ports, owner, id, {
    ...emptyRecordReading(),
    contractBalanceInCents: BALANCE_IN_CENTS,
    saleObject: SaleObject.RIGHTS,
    source: ' Edital ',
  });
  const after = await showLot(ports, owner, id, null);
  expect(after.opportunity.recordReading).toMatchObject({
    saleObject: SaleObject.RIGHTS,
    source: 'Edital',
  });
  expect(after.analysis.judgment.verdict).toBe(Verdict.AT_RISK);
  expect(after.analysis.recordAlerts.map((entry) => entry.alert)).toEqual([
    RecordAlert.RIGHTS,
    RecordAlert.DEBTOR_NOTICES_UNKNOWN,
  ]);
  expect(after.analysis.evaluation.result?.lineAmountsInCents).toContain(BALANCE_IN_CENTS);
  expect(after.analysis.scenario.costLines.map((line) => line.label)).not.toContain(
    contractLineText().label,
  );
  await expect(ports.activities.recent(group.id, 1)).resolves.toMatchObject([
    { kind: ActivityKind.RECORD_READ },
  ]);
  await expect(
    saveRecordReading(ports, owner, id, { ...emptyRecordReading(), attachmentCount: -1 }),
  ).rejects.toThrow(ValidationError);
});
