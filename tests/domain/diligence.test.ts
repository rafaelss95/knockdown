import { expect, test } from 'vitest';
import type { ChecklistAnswer } from '#source/domain/diligence';
import {
  applicableAnswers,
  checklist,
  ChecklistItem,
  ChecklistAnswerStatus,
  SaleType,
  specificItems,
} from '#source/domain/diligence';

const SHARED_ITEM_COUNT = 11;

test('builds the judicial checklist with critical and lawyer items', () => {
  const items = checklist(SaleType.JUDICIAL);
  expect(items).toHaveLength(SHARED_ITEM_COUNT + specificItems(SaleType.JUDICIAL).length);
  expect(items.find((entry) => entry.item === ChecklistItem.COURT_CASE)).toEqual({
    isCritical: true,
    item: ChecklistItem.COURT_CASE,
    needsLawyer: true,
  });
  expect(items.find((entry) => entry.item === ChecklistItem.FINANCING)).toEqual({
    isCritical: false,
    item: ChecklistItem.FINANCING,
    needsLawyer: false,
  });
});

test('adds the items of each sale type', () => {
  expect(Object.values(SaleType).map((saleType) => [saleType, specificItems(saleType)])).toEqual([
    [SaleType.DIRECT_SALE, [ChecklistItem.DEPOSIT_RULES, ChecklistItem.PROPOSAL_RULES]],
    [
      SaleType.EXTRAJUDICIAL,
      [
        ChecklistItem.AUCTION_STAGES,
        ChecklistItem.EVICTION_STEPS,
        ChecklistItem.FORMER_OWNER_PREFERENCE,
      ],
    ],
    [
      SaleType.ISOLATED_PRODUCTIVE_UNIT,
      [ChecklistItem.ASSETS_INCLUDED, ChecklistItem.COURT_APPROVAL, ChecklistItem.SUCCESSION_RISK],
    ],
    [
      SaleType.JUDICIAL,
      [
        ChecklistItem.APPEAL_RISK,
        ChecklistItem.COURT_CASE,
        ChecklistItem.DEBT_RESPONSIBILITY,
        ChecklistItem.POSSESSION_ORDER,
      ],
    ],
    [SaleType.OPEN_BIDDING, [ChecklistItem.DEPOSIT_RULES, ChecklistItem.PROPOSAL_RULES]],
  ]);
});

test('keeps the answers to shared items and drops the items of another sale type', () => {
  const answer = (item: ChecklistItem): ChecklistAnswer => ({
    answerStatus: ChecklistAnswerStatus.CONCERN,
    item,
    note: '',
    source: 'Property record',
  });
  const answers = [
    answer(ChecklistItem.COURT_CASE),
    answer(ChecklistItem.EVICTION_STEPS),
    answer(ChecklistItem.LIENS),
  ];
  expect(applicableAnswers(answers, SaleType.JUDICIAL)).toEqual([
    answer(ChecklistItem.COURT_CASE),
    answer(ChecklistItem.LIENS),
  ]);
  expect(applicableAnswers(answers, SaleType.EXTRAJUDICIAL)).toEqual([
    answer(ChecklistItem.EVICTION_STEPS),
    answer(ChecklistItem.LIENS),
  ]);
  expect(applicableAnswers(answers, null)).toEqual([answer(ChecklistItem.LIENS)]);
});
