import type { InferOutput } from 'valibot';
import { boolean, enum_, object, string } from 'valibot';

export enum ChecklistItem {
  APPEAL_RISK = 'appeal-risk',
  AREA_AND_REGULARIZATION = 'area-and-regularization',
  ASSETS_INCLUDED = 'assets-included',
  AUCTION_NOTICE = 'auction-notice',
  AUCTION_STAGES = 'auction-stages',
  COMMISSION = 'commission',
  CONDOMINIUM_DEBTS = 'condominium-debts',
  COURT_APPROVAL = 'court-approval',
  COURT_CASE = 'court-case',
  DEBT_RESPONSIBILITY = 'debt-responsibility',
  DEPOSIT_RULES = 'deposit-rules',
  EVICTION_STEPS = 'eviction-steps',
  FINANCING = 'financing',
  FORMER_OWNER_PREFERENCE = 'former-owner-preference',
  LIENS = 'liens',
  MUNICIPAL_PROPERTY_TAX = 'municipal-property-tax',
  OCCUPANCY = 'occupancy',
  PAYMENT_RULES = 'payment-rules',
  POSSESSION_ORDER = 'possession-order',
  PROPERTY_RECORD = 'property-record',
  PROPOSAL_RULES = 'proposal-rules',
  REGISTRATION_COSTS = 'registration-costs',
  SUCCESSION_RISK = 'succession-risk',
}

export enum ChecklistAnswerStatus {
  CLEAR = 'clear',
  CONCERN = 'concern',
  OPEN = 'open',
}

export enum SaleType {
  DIRECT_SALE = 'direct-sale',
  EXTRAJUDICIAL = 'extrajudicial',
  ISOLATED_PRODUCTIVE_UNIT = 'isolated-productive-unit',
  JUDICIAL = 'judicial',
  OPEN_BIDDING = 'open-bidding',
}

const sharedItems = [
  ChecklistItem.AREA_AND_REGULARIZATION,
  ChecklistItem.AUCTION_NOTICE,
  ChecklistItem.COMMISSION,
  ChecklistItem.CONDOMINIUM_DEBTS,
  ChecklistItem.FINANCING,
  ChecklistItem.LIENS,
  ChecklistItem.MUNICIPAL_PROPERTY_TAX,
  ChecklistItem.OCCUPANCY,
  ChecklistItem.PAYMENT_RULES,
  ChecklistItem.PROPERTY_RECORD,
  ChecklistItem.REGISTRATION_COSTS,
] as const;
const criticalItems = new Set<ChecklistItem>([
  ChecklistItem.AUCTION_NOTICE,
  ChecklistItem.COURT_CASE,
  ChecklistItem.DEBT_RESPONSIBILITY,
  ChecklistItem.LIENS,
  ChecklistItem.OCCUPANCY,
  ChecklistItem.PROPERTY_RECORD,
  ChecklistItem.SUCCESSION_RISK,
]);
const lawyerItems = new Set<ChecklistItem>([
  ChecklistItem.APPEAL_RISK,
  ChecklistItem.COURT_APPROVAL,
  ChecklistItem.COURT_CASE,
  ChecklistItem.DEBT_RESPONSIBILITY,
  ChecklistItem.EVICTION_STEPS,
  ChecklistItem.FORMER_OWNER_PREFERENCE,
  ChecklistItem.LIENS,
  ChecklistItem.POSSESSION_ORDER,
  ChecklistItem.SUCCESSION_RISK,
]);

export function chargesCommission(saleType: SaleType | null): boolean {
  switch (saleType) {
    case SaleType.DIRECT_SALE:
      return false;
    case SaleType.EXTRAJUDICIAL:
    case SaleType.ISOLATED_PRODUCTIVE_UNIT:
    case SaleType.JUDICIAL:
    case SaleType.OPEN_BIDDING:
    case null:
      return true;
  }
}

export function specificItems(saleType: SaleType): readonly ChecklistItem[] {
  switch (saleType) {
    case SaleType.DIRECT_SALE:
    case SaleType.OPEN_BIDDING:
      return [ChecklistItem.DEPOSIT_RULES, ChecklistItem.PROPOSAL_RULES];
    case SaleType.EXTRAJUDICIAL:
      return [
        ChecklistItem.AUCTION_STAGES,
        ChecklistItem.EVICTION_STEPS,
        ChecklistItem.FORMER_OWNER_PREFERENCE,
      ];
    case SaleType.ISOLATED_PRODUCTIVE_UNIT:
      return [
        ChecklistItem.ASSETS_INCLUDED,
        ChecklistItem.COURT_APPROVAL,
        ChecklistItem.SUCCESSION_RISK,
      ];
    case SaleType.JUDICIAL:
      return [
        ChecklistItem.APPEAL_RISK,
        ChecklistItem.COURT_CASE,
        ChecklistItem.DEBT_RESPONSIBILITY,
        ChecklistItem.POSSESSION_ORDER,
      ];
  }
}

export function checklist(saleType: SaleType): ChecklistEntry[] {
  return [sharedItems, specificItems(saleType)]
    .flat()
    .map((item) => ({
      isCritical: criticalItems.has(item),
      item,
      needsLawyer: lawyerItems.has(item),
    }));
}

export function applicableAnswers(
  answers: readonly ChecklistAnswer[],
  saleType: SaleType | null,
): ChecklistAnswer[] {
  const items = new Set<ChecklistItem>(
    saleType == null ? sharedItems : [sharedItems, specificItems(saleType)].flat(),
  );
  return answers.filter((answer) => items.has(answer.item));
}

export function concernsOf(answers: readonly ChecklistAnswer[]): ChecklistItem[] {
  const concerns: ChecklistItem[] = [];
  for (const answer of answers) {
    switch (answer.answerStatus) {
      case ChecklistAnswerStatus.CLEAR:
      case ChecklistAnswerStatus.OPEN:
        break;
      case ChecklistAnswerStatus.CONCERN:
        concerns.push(answer.item);
        break;
    }
  }
  return concerns;
}

export const checklistEntrySchema = object({
  isCritical: boolean(),
  item: enum_(ChecklistItem),
  needsLawyer: boolean(),
});
export const checklistAnswerSchema = object({
  answerStatus: enum_(ChecklistAnswerStatus),
  item: enum_(ChecklistItem),
  note: string(),
  source: string(),
});

export type ChecklistAnswer = InferOutput<typeof checklistAnswerSchema>;

export type ChecklistEntry = InferOutput<typeof checklistEntrySchema>;
