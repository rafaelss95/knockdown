import type { Activity } from '#source/contract/shared';
import { amountOf, countOf, textOf } from '#source/client/activity-values';
import { copy } from '#source/client/copy';
import { enumValue } from '#source/client/enums';
import { formatArea, formatCalendarDate, formatMoney, formatPercent } from '#source/client/format';
import {
  funnelColumnLabel,
  dealChangeLabel,
  decisionRuleLabel,
  decisionSubjectLabel,
  moveReasonLabel,
  purchaseStructureLabel,
  roleLabel,
  settingsPartLabel,
  shareModeLabel,
} from '#source/client/texts/group-labels';
import {
  comparableReachLabel,
  checklistLabel,
  checklistAnswerStatusLabel,
  debtKindLabel,
  debtPayerLabel,
  evidenceLabel,
  linkKindLabel,
  listingFieldLabel,
  lotFieldLabel,
  professionLabel,
  saleTermsPartLabel,
} from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { ActivityKind, DealChange, LinkKind, SettingsPart } from '#source/contract/shared';
import { ComparableReach } from '#source/domain/comparable';
import { DebtKind, DebtPayer } from '#source/domain/debt';
import { DecisionRule, DecisionSubject } from '#source/domain/decision';
import { ChecklistItem, ChecklistAnswerStatus } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import { MoveReason, funnelColumns } from '#source/domain/funnel';
import { MemberRole, PurchaseStructure, ShareMode } from '#source/domain/group';
import { ListingField } from '#source/domain/listing-reading';
import { LotField } from '#source/domain/lot';
import { Profession } from '#source/domain/review';
import { SaleTermsPart } from '#source/domain/sale-terms';

const partsByKind: Readonly<Record<ActivityKind, (activity: Activity) => ReadonlyArray<string>>> = {
  [ActivityKind.BID_EDITED]: changeParts,
  [ActivityKind.BID_RECORDED]: changeParts,
  [ActivityKind.BID_UNDONE]: changeParts,
  [ActivityKind.CARD_MOVED]: changeParts,
  [ActivityKind.CHECKLIST_ANSWERED]: checklistParts,
  [ActivityKind.COMPARABLE_ADDED]: comparableParts,
  [ActivityKind.COMPARABLE_REMOVED]: comparableParts,
  [ActivityKind.COST_LINE_REMOVED]: costLineParts,
  [ActivityKind.COST_LINE_SAVED]: costLineParts,
  [ActivityKind.DAILY_RUN]: dailyRunParts,
  [ActivityKind.DEAL_CHANGED]: dealParts,
  [ActivityKind.DEBT_RECORDED]: debtParts,
  [ActivityKind.DEBT_REMOVED]: debtParts,
  [ActivityKind.DOCUMENTS_CHANGED]: changeParts,
  [ActivityKind.LIST_CHECKED]: listCheckParts,
  [ActivityKind.LIST_IMPORTED]: listImportParts,
  [ActivityKind.LOT_ARCHIVED]: changeParts,
  [ActivityKind.LOT_CHANGED]: changeParts,
  [ActivityKind.LOT_CREATED]: changeParts,
  [ActivityKind.LOT_RESTORED]: changeParts,
  [ActivityKind.RECORD_READ]: changeParts,
  [ActivityKind.REVIEW_RECORDED]: reviewParts,
  [ActivityKind.SALE_TERMS_CHANGED]: changeParts,
  [ActivityKind.SALE_TERMS_CHECKED]: changeParts,
  [ActivityKind.SCENARIO_CHANGED]: scenarioParts,
  [ActivityKind.SETTINGS_CHANGED]: settingsParts,
  [ActivityKind.VOTE_CAST]: changeParts,
};

export function activityDetail(activity: Activity): string {
  return partsByKind[activity.kind](activity)
    .filter((part) => part.length > 0)
    .join(' · ');
}

function checklistParts(activity: Activity): ReadonlyArray<string> {
  return [
    labelOf(activity, 'item', Object.values(ChecklistItem), checklistLabel),
    labelOf(
      activity,
      'answerStatus',
      Object.values(ChecklistAnswerStatus),
      checklistAnswerStatusLabel,
    ),
    textOf(activity, 'source'),
  ];
}

function comparableParts(activity: Activity): ReadonlyArray<string> {
  const area = amountOf(activity, 'areaInSquareDecimeters');
  return [
    labelOf(activity, 'reach', Object.values(ComparableReach), comparableReachLabel),
    formatMoney(amountOf(activity, 'priceInCents')),
    area == null ? '' : formatArea(area),
    textOf(activity, 'link'),
  ];
}

function costLineParts(activity: Activity): ReadonlyArray<string> {
  return [
    textOf(activity, 'label'),
    costText(activity),
    labelOf(activity, 'evidence', Object.values(EvidenceClass), evidenceLabel),
    textOf(activity, 'source'),
  ];
}

function dailyRunParts(activity: Activity): ReadonlyArray<string> {
  return [
    `${copy.import.lotsChecked}: ${String(countOf(activity, 'checked'))}`,
    `${copy.funnel.cardsMoved}: ${String(countOf(activity, 'moved'))}`,
    `${screenCopy.task.criticalOpen}: ${String(countOf(activity, 'criticalTasks'))}`,
    `${screenCopy.today.lotsWorthwhile}: ${String(countOf(activity, 'worthwhile'))}`,
    `${copy.notification.digestsEmailed}: ${String(countOf(activity, 'emailed'))}`,
  ];
}

function dealParts(activity: Activity): ReadonlyArray<string> {
  return [
    labelOf(activity, 'change', Object.values(DealChange), dealChangeLabel),
    textOf(activity, 'person'),
    labelOf(activity, 'role', Object.values(MemberRole), roleLabel),
    labeledMoney(activity, 'maximumContributionInCents', screenCopy.deal.maximumContribution),
    labelOf(activity, 'shareMode', Object.values(ShareMode), shareModeLabel),
    labelOf(
      activity,
      'purchaseStructure',
      Object.values(PurchaseStructure),
      purchaseStructureLabel,
    ),
    textOf(activity, 'exitRule'),
  ];
}

function debtParts(activity: Activity): ReadonlyArray<string> {
  return [
    labelOf(activity, 'kind', Object.values(DebtKind), debtKindLabel),
    textOf(activity, 'year'),
    formatMoney(amountOf(activity, 'totalInCents')),
    labelOf(activity, 'payer', Object.values(DebtPayer), debtPayerLabel),
    textOf(activity, 'source'),
  ];
}

function listCheckParts(activity: Activity): ReadonlyArray<string> {
  return [
    textOf(activity, 'state'),
    countOf(activity, 'isAvailable') === 1
      ? copy.import.listAvailable
      : `${copy.import.listRefused} (${String(countOf(activity, 'httpStatus'))})`,
  ];
}

function listImportParts(activity: Activity): ReadonlyArray<string> {
  return [
    `${copy.import.lotsCreated}: ${String(countOf(activity, 'created'))}`,
    `${copy.import.lotsChanged}: ${String(countOf(activity, 'changed'))}`,
    `${copy.import.lotsUnchanged}: ${String(countOf(activity, 'unchanged'))}`,
    `${copy.import.lotsDelisted}: ${String(countOf(activity, 'delisted'))}`,
    `${copy.import.lotsSkipped}: ${String(countOf(activity, 'skipped'))}`,
    `${copy.import.rejectedRows}: ${String(countOf(activity, 'rejected'))}`,
    textOf(activity, 'states'),
    textOf(activity, 'origin'),
  ];
}

function reviewParts(activity: Activity): ReadonlyArray<string> {
  return [
    labelOf(activity, 'profession', Object.values(Profession), professionLabel),
    textOf(activity, 'professionalName'),
    formatCalendarDate(textOf(activity, 'reviewedOn')),
  ];
}

function scenarioParts(activity: Activity): ReadonlyArray<string> {
  return [
    labeledMoney(activity, 'salePriceInCents', copy.lot.salePrice),
    labelOf(activity, 'salePriceEvidence', Object.values(EvidenceClass), evidenceLabel),
    textOf(activity, 'salePriceSource'),
    labeledCount(activity, 'monthsToSale', screenCopy.scenario.monthsToSale),
    labeledMoney(activity, 'plannedBidInCents', copy.bid.planned),
  ];
}

function settingsParts(activity: Activity): ReadonlyArray<string> {
  return [
    labelOf(activity, 'part', Object.values(SettingsPart), settingsPartLabel),
    labelOf(activity, 'subject', Object.values(DecisionSubject), decisionSubjectLabel),
    labelOf(activity, 'rule', Object.values(DecisionRule), decisionRuleLabel),
    textOf(activity, 'person'),
  ];
}

function changeParts(activity: Activity): ReadonlyArray<string> {
  const reasonText = textOf(activity, 'reason');
  const reason = enumValue(Object.values(MoveReason), reasonText);
  const destination = enumValue(funnelColumns, textOf(activity, 'to'));
  return [
    destination == null ? '' : funnelColumnLabel(destination),
    reason == null ? reasonText : moveReasonLabel(reason),
    labelOf(activity, 'subject', Object.values(DecisionSubject), decisionSubjectLabel),
    listedLabels(textOf(activity, 'fields'), Object.values(LotField), lotFieldLabel),
    listedLabels(textOf(activity, 'edited'), Object.values(ListingField), listingFieldLabel),
    listedLabels(textOf(activity, 'parts'), Object.values(SaleTermsPart), saleTermsPartLabel),
    listedLabels(textOf(activity, 'documents'), Object.values(LinkKind), linkKindLabel),
  ];
}

function costText(activity: Activity): string {
  const amountInCents = amountOf(activity, 'amountInCents');
  if (amountInCents != null) {
    return formatMoney(amountInCents);
  }
  return formatPercent(amountOf(activity, 'rateInBasisPoints'));
}

function labeledMoney(activity: Activity, key: string, label: string): string {
  const amountInCents = amountOf(activity, key);
  return amountInCents == null ? '' : `${label} ${formatMoney(amountInCents)}`;
}

function labeledCount(activity: Activity, key: string, label: string): string {
  const count = amountOf(activity, key);
  return count == null ? '' : `${label} ${String(count)}`;
}

function labelOf<T extends string>(
  activity: Activity,
  key: string,
  members: ReadonlyArray<T>,
  label: (member: T) => string,
): string {
  const member = enumValue(members, textOf(activity, key));
  return member == null ? '' : label(member);
}

function listedLabels<T extends string>(
  text: string,
  members: ReadonlyArray<T>,
  label: (member: T) => string,
): string {
  const names: string[] = [];
  for (const word of text.split(' ')) {
    const member = enumValue(members, word);
    if (member == null) {
      continue;
    }
    names.push(label(member));
  }
  return names.join(', ');
}
