import type { InferOutput } from 'valibot';
import { boolean, enum_, nullable, number, object, string } from 'valibot';
import { auctionDateOf, dayCountBetween, isCalendarDate } from '#source/domain/calendar';
import { SaleType } from '#source/domain/diligence';
import { listSchema } from '#source/domain/list-schema';
import { ratioInBasisPoints } from '#source/domain/money';

const STALE_APPRAISAL_DAY_COUNT = 365;
export const LOW_PRICE_IN_BASIS_POINTS = 5000;

export enum SaleObject {
  BARE_OWNERSHIP = 'bare-ownership',
  FULL_OWNERSHIP = 'full-ownership',
  IDEAL_FRACTION = 'ideal-fraction',
  RIGHTS = 'rights',
}

export enum RecordFlag {
  ADVERSE_POSSESSION = 'adverse-possession',
  FIDUCIARY_LIEN = 'fiduciary-lien',
  FOREIRO = 'foreiro',
  INALIENABILITY = 'inalienability',
  LEASE = 'lease',
  MORTGAGE = 'mortgage',
  SEPARATE_PARKING = 'separate-parking',
  SETTLEMENT_IN_KIND = 'settlement-in-kind',
  UNAVAILABILITY = 'unavailability',
  USUFRUCT = 'usufruct',
}

export enum NoticeKind {
  CREDITORS_RANKING = 'creditors-ranking',
  FREE_OF_LIENS = 'free-of-liens',
  OTHER_DEBTS_TO_BUYER = 'other-debts-to-buyer',
  PAID_FROM_PRICE = 'paid-from-price',
}

export enum RecordAlert {
  ADVERSE_POSSESSION = 'adverse-possession',
  ATTACHMENTS = 'attachments',
  BARE_OWNERSHIP = 'bare-ownership',
  CREDITORS_RANKING = 'creditors-ranking',
  DATES_UNNOTIFIED = 'dates-unnotified',
  DEBTOR_NOTICES_UNKNOWN = 'debtor-notices-unknown',
  DEBTOR_UNNOTIFIED = 'debtor-unnotified',
  FIDUCIARY_LIEN = 'fiduciary-lien',
  FOREIRO = 'foreiro',
  IDEAL_FRACTION = 'ideal-fraction',
  INALIENABILITY = 'inalienability',
  LEASE = 'lease',
  LOW_PRICE = 'low-price',
  MORTGAGE_UNNOTIFIED = 'mortgage-unnotified',
  OTHER_DEBTS_TO_BUYER = 'other-debts-to-buyer',
  PAID_FROM_PRICE = 'paid-from-price',
  RIGHTS = 'rights',
  SEPARATE_PARKING = 'separate-parking',
  SETTLEMENT_IN_KIND = 'settlement-in-kind',
  STALE_APPRAISAL = 'stale-appraisal',
  UNAVAILABILITY = 'unavailability',
  USUFRUCT = 'usufruct',
}

export enum AlertWeight {
  BLOCKING = 'blocking',
  NOTE = 'note',
  WARNING = 'warning',
}

export enum RiskLevel {
  HIGH = 'high',
  LOW = 'low',
  MEDIUM = 'medium',
}

export enum RecordProblem {
  APPRAISAL_DATE = 'appraisal-date',
  ATTACHMENT_COUNT = 'attachment-count',
  CONTRACT_BALANCE = 'contract-balance',
}

export const recordFlags = [
  RecordFlag.MORTGAGE,
  RecordFlag.FIDUCIARY_LIEN,
  RecordFlag.UNAVAILABILITY,
  RecordFlag.INALIENABILITY,
  RecordFlag.USUFRUCT,
  RecordFlag.ADVERSE_POSSESSION,
  RecordFlag.SETTLEMENT_IN_KIND,
  RecordFlag.LEASE,
  RecordFlag.SEPARATE_PARKING,
  RecordFlag.FOREIRO,
] as const;
const flagAlertEntries: Readonly<Record<RecordFlag, AlertEntry | null>> = {
  [RecordFlag.ADVERSE_POSSESSION]: null,
  [RecordFlag.FIDUCIARY_LIEN]: { alert: RecordAlert.FIDUCIARY_LIEN, weight: AlertWeight.WARNING },
  [RecordFlag.FOREIRO]: { alert: RecordAlert.FOREIRO, weight: AlertWeight.WARNING },
  [RecordFlag.INALIENABILITY]: { alert: RecordAlert.INALIENABILITY, weight: AlertWeight.NOTE },
  [RecordFlag.LEASE]: { alert: RecordAlert.LEASE, weight: AlertWeight.WARNING },
  [RecordFlag.MORTGAGE]: null,
  [RecordFlag.SEPARATE_PARKING]: {
    alert: RecordAlert.SEPARATE_PARKING,
    weight: AlertWeight.WARNING,
  },
  [RecordFlag.SETTLEMENT_IN_KIND]: {
    alert: RecordAlert.SETTLEMENT_IN_KIND,
    weight: AlertWeight.NOTE,
  },
  [RecordFlag.UNAVAILABILITY]: { alert: RecordAlert.UNAVAILABILITY, weight: AlertWeight.NOTE },
  [RecordFlag.USUFRUCT]: { alert: RecordAlert.USUFRUCT, weight: AlertWeight.WARNING },
};

export function emptyRecordReading(): RecordReading {
  return {
    appraisalDate: null,
    attachmentCount: 0,
    contractBalanceInCents: null,
    flags: [],
    isDebtorNotified: null,
    isDebtorToldOfDates: null,
    isMortgageCreditorNotified: null,
    noticeKind: null,
    saleObject: SaleObject.FULL_OWNERSHIP,
    source: '',
  };
}

export function recordProblems(reading: RecordReading): ReadonlyArray<RecordProblem> {
  const problems: RecordProblem[] = [];
  if (!Number.isSafeInteger(reading.attachmentCount) || reading.attachmentCount < 0) {
    problems.push(RecordProblem.ATTACHMENT_COUNT);
  }
  if (reading.appraisalDate != null && !isCalendarDate(reading.appraisalDate)) {
    problems.push(RecordProblem.APPRAISAL_DATE);
  }
  const balance = reading.contractBalanceInCents;
  if (balance != null && (!Number.isSafeInteger(balance) || balance < 0)) {
    problems.push(RecordProblem.CONTRACT_BALANCE);
  }
  return problems;
}

export function recordAlerts(
  reading: RecordReading,
  context: AlertContext,
): ReadonlyArray<AlertEntry> {
  return [
    blockingAlerts(reading),
    attachmentAlerts(reading.attachmentCount),
    flagAlerts(reading.flags),
    noticeAlerts(reading.noticeKind),
    saleTypeAlerts(reading, context),
  ].flat();
}

function blockingAlerts(reading: RecordReading): ReadonlyArray<AlertEntry> {
  const alerts: AlertEntry[] = [];
  const objectAlert = saleObjectAlert(reading.saleObject);
  if (objectAlert != null) {
    alerts.push({ alert: objectAlert, weight: AlertWeight.BLOCKING });
  }
  if (reading.flags.includes(RecordFlag.MORTGAGE) && reading.isMortgageCreditorNotified !== true) {
    alerts.push({ alert: RecordAlert.MORTGAGE_UNNOTIFIED, weight: AlertWeight.BLOCKING });
  }
  if (reading.flags.includes(RecordFlag.ADVERSE_POSSESSION)) {
    alerts.push({ alert: RecordAlert.ADVERSE_POSSESSION, weight: AlertWeight.BLOCKING });
  }
  return alerts;
}

function attachmentAlerts(attachmentCount: number): ReadonlyArray<AlertEntry> {
  if (attachmentCount <= 0) {
    return [];
  }
  const weight = attachmentCount > 1 ? AlertWeight.WARNING : AlertWeight.NOTE;
  return [{ alert: RecordAlert.ATTACHMENTS, weight }];
}

function flagAlerts(flags: ReadonlyArray<RecordFlag>): ReadonlyArray<AlertEntry> {
  return flags.flatMap((flag) => flagAlertEntries[flag] ?? []);
}

function noticeAlerts(noticeKind: NoticeKind | null): ReadonlyArray<AlertEntry> {
  const alert = noticeKind == null ? null : noticeAlertOf(noticeKind);
  return alert == null ? [] : [{ alert, weight: AlertWeight.WARNING }];
}

function saleTypeAlerts(reading: RecordReading, context: AlertContext): ReadonlyArray<AlertEntry> {
  switch (context.saleType) {
    case SaleType.DIRECT_SALE:
      return [];
    case SaleType.EXTRAJUDICIAL:
      return debtorNoticeAlerts(reading);
    case SaleType.ISOLATED_PRODUCTIVE_UNIT:
      return [];
    case SaleType.JUDICIAL:
      return [
        isStale(reading.appraisalDate, context.now)
          ? [{ alert: RecordAlert.STALE_APPRAISAL, weight: AlertWeight.WARNING }]
          : [],
        isLowPrice(context) ? [{ alert: RecordAlert.LOW_PRICE, weight: AlertWeight.WARNING }] : [],
      ].flat();
    case SaleType.OPEN_BIDDING:
    case null:
      return [];
  }
}

export function recordRiskLevel(alerts: ReadonlyArray<AlertEntry>): RiskLevel {
  if (hasBlockingAlert(alerts)) {
    return RiskLevel.HIGH;
  }
  return alerts.some((entry) => entry.weight === AlertWeight.WARNING)
    ? RiskLevel.MEDIUM
    : RiskLevel.LOW;
}

function debtorNoticeAlerts(reading: RecordReading): ReadonlyArray<AlertEntry> {
  const alerts: AlertEntry[] = [];
  if (reading.isDebtorNotified === false) {
    alerts.push({ alert: RecordAlert.DEBTOR_UNNOTIFIED, weight: AlertWeight.BLOCKING });
  }
  if (reading.isDebtorToldOfDates === false) {
    alerts.push({ alert: RecordAlert.DATES_UNNOTIFIED, weight: AlertWeight.WARNING });
  }
  if (reading.isDebtorNotified == null || reading.isDebtorToldOfDates == null) {
    alerts.push({ alert: RecordAlert.DEBTOR_NOTICES_UNKNOWN, weight: AlertWeight.NOTE });
  }
  return alerts;
}

export function hasBlockingAlert(alerts: ReadonlyArray<AlertEntry>): boolean {
  return alerts.some((entry) => entry.weight === AlertWeight.BLOCKING);
}

function saleObjectAlert(saleObject: SaleObject): RecordAlert | null {
  switch (saleObject) {
    case SaleObject.BARE_OWNERSHIP:
      return RecordAlert.BARE_OWNERSHIP;
    case SaleObject.FULL_OWNERSHIP:
      return null;
    case SaleObject.IDEAL_FRACTION:
      return RecordAlert.IDEAL_FRACTION;
    case SaleObject.RIGHTS:
      return RecordAlert.RIGHTS;
  }
}

function noticeAlertOf(kind: NoticeKind): RecordAlert | null {
  switch (kind) {
    case NoticeKind.CREDITORS_RANKING:
      return RecordAlert.CREDITORS_RANKING;
    case NoticeKind.FREE_OF_LIENS:
      return null;
    case NoticeKind.OTHER_DEBTS_TO_BUYER:
      return RecordAlert.OTHER_DEBTS_TO_BUYER;
    case NoticeKind.PAID_FROM_PRICE:
      return RecordAlert.PAID_FROM_PRICE;
  }
}

function isStale(appraisalDate: string | null, now: string): boolean {
  if (appraisalDate == null) {
    return false;
  }
  return dayCountBetween(appraisalDate, auctionDateOf(now)) > STALE_APPRAISAL_DAY_COUNT;
}

function isLowPrice(context: AlertContext): boolean {
  const { appraisalValueInCents, bidInCents } = context;
  if (appraisalValueInCents == null || appraisalValueInCents <= 0 || bidInCents == null) {
    return false;
  }
  const ratio = ratioInBasisPoints(bidInCents, appraisalValueInCents) ?? LOW_PRICE_IN_BASIS_POINTS;
  return ratio < LOW_PRICE_IN_BASIS_POINTS;
}

export const alertEntrySchema = object({ alert: enum_(RecordAlert), weight: enum_(AlertWeight) });
export const recordReadingSchema = object({
  appraisalDate: nullable(string()),
  attachmentCount: number(),
  contractBalanceInCents: nullable(number()),
  flags: listSchema(enum_(RecordFlag)),
  isDebtorNotified: nullable(boolean()),
  isDebtorToldOfDates: nullable(boolean()),
  isMortgageCreditorNotified: nullable(boolean()),
  noticeKind: nullable(enum_(NoticeKind)),
  saleObject: enum_(SaleObject),
  source: string(),
});

export type AlertContext = {
  appraisalValueInCents: number | null;
  bidInCents: number | null;
  now: string;
  saleType: SaleType | null;
};

export type AlertEntry = InferOutput<typeof alertEntrySchema>;

export type RecordReading = InferOutput<typeof recordReadingSchema>;
