import type { InferOutput } from 'valibot';
import { array, boolean, enum_, nullable, number, object, pipe, readonly, string } from 'valibot';
import { auctionDateOf, isCalendarDate, shiftedDate } from '#source/domain/calendar';
import { SaleType } from '#source/domain/diligence';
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

export function recordProblems(reading: RecordReading): RecordProblem[] {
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

export function recordAlerts(reading: RecordReading, context: AlertContext): AlertEntry[] {
  const alerts: AlertEntry[] = [];
  const add = (alert: RecordAlert, weight: AlertWeight): void => {
    alerts.push({ alert, weight });
  };
  const objectAlert = saleObjectAlert(reading.saleObject);
  if (objectAlert != null) {
    add(objectAlert, AlertWeight.BLOCKING);
  }
  if (reading.flags.includes(RecordFlag.MORTGAGE) && reading.isMortgageCreditorNotified !== true) {
    add(RecordAlert.MORTGAGE_UNNOTIFIED, AlertWeight.BLOCKING);
  }
  if (reading.flags.includes(RecordFlag.ADVERSE_POSSESSION)) {
    add(RecordAlert.ADVERSE_POSSESSION, AlertWeight.BLOCKING);
  }
  if (reading.attachmentCount > 0) {
    add(
      RecordAlert.ATTACHMENTS,
      reading.attachmentCount > 1 ? AlertWeight.WARNING : AlertWeight.NOTE,
    );
  }
  for (const flag of reading.flags) {
    const flagAlert = flagAlertOf(flag);
    if (flagAlert == null) {
      continue;
    }
    add(flagAlert.alert, flagAlert.weight);
  }
  const noticeAlert = reading.noticeKind == null ? null : noticeAlertOf(reading.noticeKind);
  if (noticeAlert != null) {
    add(noticeAlert, AlertWeight.WARNING);
  }
  for (const entry of saleTypeAlerts(reading, context)) {
    add(entry.alert, entry.weight);
  }
  return alerts;
}

function saleTypeAlerts(reading: RecordReading, context: AlertContext): readonly AlertEntry[] {
  switch (context.saleType) {
    case SaleType.DIRECT_SALE:
    case SaleType.ISOLATED_PRODUCTIVE_UNIT:
    case SaleType.OPEN_BIDDING:
    case null:
      return [];
    case SaleType.EXTRAJUDICIAL:
      return debtorNoticeAlerts(reading);
    case SaleType.JUDICIAL:
      return [
        ...(isStale(reading.appraisalDate, context.now)
          ? [{ alert: RecordAlert.STALE_APPRAISAL, weight: AlertWeight.WARNING }]
          : []),
        ...(isLowPrice(context)
          ? [{ alert: RecordAlert.LOW_PRICE, weight: AlertWeight.WARNING }]
          : []),
      ];
  }
}

export function recordRiskLevel(alerts: readonly AlertEntry[]): RiskLevel {
  if (hasBlockingAlert(alerts)) {
    return RiskLevel.HIGH;
  }
  return alerts.some((entry) => entry.weight === AlertWeight.WARNING)
    ? RiskLevel.MEDIUM
    : RiskLevel.LOW;
}

function debtorNoticeAlerts(reading: RecordReading): AlertEntry[] {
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

export function hasBlockingAlert(alerts: readonly AlertEntry[]): boolean {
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

function flagAlertOf(flag: RecordFlag): AlertEntry | null {
  switch (flag) {
    case RecordFlag.ADVERSE_POSSESSION:
    case RecordFlag.MORTGAGE:
      return null;
    case RecordFlag.FIDUCIARY_LIEN:
      return { alert: RecordAlert.FIDUCIARY_LIEN, weight: AlertWeight.WARNING };
    case RecordFlag.FOREIRO:
      return { alert: RecordAlert.FOREIRO, weight: AlertWeight.WARNING };
    case RecordFlag.INALIENABILITY:
      return { alert: RecordAlert.INALIENABILITY, weight: AlertWeight.NOTE };
    case RecordFlag.LEASE:
      return { alert: RecordAlert.LEASE, weight: AlertWeight.WARNING };
    case RecordFlag.SEPARATE_PARKING:
      return { alert: RecordAlert.SEPARATE_PARKING, weight: AlertWeight.WARNING };
    case RecordFlag.SETTLEMENT_IN_KIND:
      return { alert: RecordAlert.SETTLEMENT_IN_KIND, weight: AlertWeight.NOTE };
    case RecordFlag.UNAVAILABILITY:
      return { alert: RecordAlert.UNAVAILABILITY, weight: AlertWeight.NOTE };
    case RecordFlag.USUFRUCT:
      return { alert: RecordAlert.USUFRUCT, weight: AlertWeight.WARNING };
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
  return appraisalDate < shiftedDate(auctionDateOf(now), -STALE_APPRAISAL_DAY_COUNT);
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
  flags: pipe(array(enum_(RecordFlag)), readonly()),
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
