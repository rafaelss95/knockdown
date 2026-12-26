import { expect, test } from 'vitest';
import type { AlertEntry, RecordReading } from '#source/domain/record-reading';
import { SaleType } from '#source/domain/diligence';
import {
  AlertWeight,
  emptyRecordReading,
  hasBlockingAlert,
  NoticeKind,
  RecordAlert,
  recordAlerts,
  RecordFlag,
  recordProblems,
  recordRiskLevel,
  RiskLevel,
  SaleObject,
} from '#source/domain/record-reading';
import { Verdict, withRisk } from '#source/domain/verdict';

const NOW = '2026-12-09T12:00:00.000Z';
const APPRAISAL_IN_CENTS = 20_000_000;
const LOW_BID_IN_CENTS = 9_000_000;
const FAIR_BID_IN_CENTS = 12_000_000;
const blockingFlags = new Set([RecordFlag.ADVERSE_POSSESSION, RecordFlag.MORTGAGE]);
const judicial = {
  appraisalValueInCents: APPRAISAL_IN_CENTS,
  bidInCents: FAIR_BID_IN_CENTS,
  now: NOW,
  saleType: SaleType.JUDICIAL,
};

test('raises no alert for full ownership with a clean record', () => {
  expect(recordAlerts(emptyRecordReading(), judicial)).toStrictEqual([]);
  expect(recordProblems(emptyRecordReading())).toStrictEqual([]);
});

test('blocks rights, ideal fractions, bare ownership, an unnotified mortgage, and adverse possession', () => {
  expect(blocking({ saleObject: SaleObject.RIGHTS })).toStrictEqual([RecordAlert.RIGHTS]);
  expect(blocking({ saleObject: SaleObject.IDEAL_FRACTION })).toStrictEqual([
    RecordAlert.IDEAL_FRACTION,
  ]);
  expect(blocking({ saleObject: SaleObject.BARE_OWNERSHIP })).toStrictEqual([
    RecordAlert.BARE_OWNERSHIP,
  ]);
  expect(blocking({ flags: [RecordFlag.MORTGAGE] })).toStrictEqual([
    RecordAlert.MORTGAGE_UNNOTIFIED,
  ]);
  expect(
    blocking({ flags: [RecordFlag.MORTGAGE], isMortgageCreditorNotified: true }),
  ).toStrictEqual([]);
  expect(blocking({ flags: [RecordFlag.ADVERSE_POSSESSION] })).toStrictEqual([
    RecordAlert.ADVERSE_POSSESSION,
  ]);
});

test('warns and notes the other findings of the record and the notice', () => {
  const alerts = recordAlerts(
    {
      ...emptyRecordReading(),
      appraisalDate: '2025-06-30',
      attachmentCount: 2,
      flags: Object.values(RecordFlag).filter((flag) => !blockingFlags.has(flag)),
      noticeKind: NoticeKind.OTHER_DEBTS_TO_BUYER,
    },
    { ...judicial, bidInCents: LOW_BID_IN_CENTS },
  );
  expect(alerts.map((entry) => entry.alert)).toStrictEqual([
    RecordAlert.ATTACHMENTS,
    RecordAlert.FIDUCIARY_LIEN,
    RecordAlert.FOREIRO,
    RecordAlert.INALIENABILITY,
    RecordAlert.LEASE,
    RecordAlert.SEPARATE_PARKING,
    RecordAlert.SETTLEMENT_IN_KIND,
    RecordAlert.UNAVAILABILITY,
    RecordAlert.USUFRUCT,
    RecordAlert.OTHER_DEBTS_TO_BUYER,
    RecordAlert.STALE_APPRAISAL,
    RecordAlert.LOW_PRICE,
  ]);
  expect(hasBlockingAlert(alerts)).toBe(false);
  const single = recordAlerts({ ...emptyRecordReading(), attachmentCount: 1 }, judicial);
  expect(single).toStrictEqual([{ alert: RecordAlert.ATTACHMENTS, weight: AlertWeight.NOTE }]);
  const kinds = [
    NoticeKind.CREDITORS_RANKING,
    NoticeKind.PAID_FROM_PRICE,
    NoticeKind.FREE_OF_LIENS,
  ];
  expect(
    kinds.map((noticeKind) =>
      recordAlerts({ ...emptyRecordReading(), noticeKind }, judicial).map((entry) => entry.alert),
    ),
  ).toStrictEqual([[RecordAlert.CREDITORS_RANKING], [RecordAlert.PAID_FROM_PRICE], []]);
  expect(
    recordAlerts(
      {
        ...emptyRecordReading(),
        appraisalDate: '2020-01-01',
        isDebtorNotified: true,
        isDebtorToldOfDates: true,
      },
      { ...judicial, appraisalValueInCents: null, saleType: SaleType.EXTRAJUDICIAL },
    ),
  ).toStrictEqual([]);
});

test('refuses a broken count, date, or balance', () => {
  expect(
    recordProblems({
      ...emptyRecordReading(),
      appraisalDate: 'last year',
      attachmentCount: -1,
      contractBalanceInCents: -1,
    }),
  ).toStrictEqual(['attachment-count', 'appraisal-date', 'contract-balance']);
});

test('turns a profitable verdict into a risk to weigh and leaves the others', () => {
  const judgment = {
    bidInCents: FAIR_BID_IN_CENTS,
    isPessimisticLoss: false,
    maximumBidInCents: null,
    missingInputs: [],
    pessimisticProfitInCents: null,
    returnOnTotalCostInBasisPoints: null,
    targetReturnInBasisPoints: null,
    verdict: Verdict.WORTHWHILE,
  };
  expect(withRisk(judgment, true).verdict).toBe(Verdict.AT_RISK);
  expect(withRisk({ ...judgment, verdict: Verdict.LOSS }, true).verdict).toBe(Verdict.LOSS);
  expect(withRisk(judgment, false).verdict).toBe(Verdict.WORTHWHILE);
});

test('checks the notices to the debtor in an extrajudicial sale', () => {
  const extrajudicial = { ...judicial, saleType: SaleType.EXTRAJUDICIAL };
  const alertsOf = (reading: Partial<RecordReading>): AlertEntry[] =>
    recordAlerts({ ...emptyRecordReading(), ...reading }, extrajudicial);
  expect(alertsOf({})).toStrictEqual([
    { alert: RecordAlert.DEBTOR_NOTICES_UNKNOWN, weight: AlertWeight.NOTE },
  ]);
  expect(alertsOf({ isDebtorNotified: false, isDebtorToldOfDates: false })).toStrictEqual([
    { alert: RecordAlert.DEBTOR_UNNOTIFIED, weight: AlertWeight.BLOCKING },
    { alert: RecordAlert.DATES_UNNOTIFIED, weight: AlertWeight.WARNING },
  ]);
  expect(alertsOf({ isDebtorNotified: true, isDebtorToldOfDates: true })).toStrictEqual([]);
});

test('sums up the alerts in one risk level', () => {
  expect(recordRiskLevel([])).toBe(RiskLevel.LOW);
  expect(recordRiskLevel([{ alert: RecordAlert.LEASE, weight: AlertWeight.NOTE }])).toBe(
    RiskLevel.LOW,
  );
  expect(recordRiskLevel([{ alert: RecordAlert.LEASE, weight: AlertWeight.WARNING }])).toBe(
    RiskLevel.MEDIUM,
  );
  expect(
    recordRiskLevel([
      { alert: RecordAlert.LEASE, weight: AlertWeight.WARNING },
      { alert: RecordAlert.RIGHTS, weight: AlertWeight.BLOCKING },
    ]),
  ).toBe(RiskLevel.HIGH);
});

function blocking(reading: Partial<ReturnType<typeof emptyRecordReading>>): RecordAlert[] {
  return recordAlerts({ ...emptyRecordReading(), ...reading }, judicial)
    .filter((entry) => entry.weight === AlertWeight.BLOCKING)
    .map((entry) => entry.alert);
}
