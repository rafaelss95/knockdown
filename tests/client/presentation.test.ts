import { expect, test } from 'vitest';
import {
  basisPointsToField,
  formatArea,
  formatDateTime,
  formatMoney,
  formatPercent,
  parseBasisPoints,
  parseCents,
  parseWholeNumber,
} from '#source/client/format';
import {
  activityLabel,
  bidProgressStatusLabel,
  bindingLabel,
  funnelColumnLabel,
  funnelRuleLabel,
  dealChangeLabel,
  decisionSubjectLabel,
  groupProblemLabel,
  moveReasonLabel,
  outcomeLabel,
  paymentMethodLabel,
  roleLabel,
  rowProblemLabel,
  settingsPartLabel,
  shareModeLabel,
  taskLabel,
} from '#source/client/texts/group-labels';
import {
  checklistLabel,
  costGroupLabel,
  costKindLabel,
  evidenceLabel,
  propertyKindLabel,
  saleTypeLabel,
  timingLabel,
} from '#source/client/texts/lot-labels';
import { RowProblem } from '#source/contract/list-import';
import { centsToInput } from '#source/contract/money-text';
import { ActivityKind, DealChange, SettingsPart } from '#source/contract/shared';
import { BidProgressStatus, PaymentMethod } from '#source/domain/bid';
import { CostGroup, CostLineKind, CostTiming } from '#source/domain/cost-line';
import { DecisionOutcome, DecisionSubject } from '#source/domain/decision';
import { ChecklistItem, SaleType } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import { FunnelColumn, MoveReason } from '#source/domain/funnel';
import { BindingLimit, GroupProblem, MemberRole, ShareMode } from '#source/domain/group';
import { PropertyKind } from '#source/domain/lot';
import { TaskKind } from '#source/domain/tasks';

const AREA_IN_SQUARE_DECIMETERS = 4425;
const AMOUNT_IN_CENTS = 2_286_911;
const RATE_IN_BASIS_POINTS = 2040;
const NEGATIVE_AMOUNT_IN_CENTS = -105;

function labelsOf<T extends string>(members: readonly T[], label: (member: T) => string): string[] {
  return members.map((member) => label(member));
}

test('names every member of every enum shown in the interface', () => {
  const labels = [
    ...labelsOf(Object.values(ActivityKind), activityLabel),
    ...labelsOf(Object.values(BidProgressStatus), bidProgressStatusLabel),
    ...labelsOf(Object.values(BindingLimit), bindingLabel),
    ...labelsOf(Object.values(FunnelColumn), funnelColumnLabel),
    ...labelsOf(Object.values(FunnelColumn), funnelRuleLabel),
    ...labelsOf(Object.values(ChecklistItem), checklistLabel),
    ...labelsOf(Object.values(CostGroup), costGroupLabel),
    ...labelsOf(Object.values(CostLineKind), costKindLabel),
    ...labelsOf(Object.values(DealChange), dealChangeLabel),
    ...labelsOf(Object.values(DecisionSubject), decisionSubjectLabel),
    ...labelsOf(Object.values(EvidenceClass), evidenceLabel),
    ...labelsOf(Object.values(GroupProblem), groupProblemLabel),
    ...labelsOf(Object.values(MoveReason), moveReasonLabel),
    ...labelsOf(Object.values(DecisionOutcome), outcomeLabel),
    ...labelsOf(Object.values(PaymentMethod), paymentMethodLabel),
    ...labelsOf(Object.values(PropertyKind), propertyKindLabel),
    ...labelsOf(Object.values(MemberRole), roleLabel),
    ...labelsOf(Object.values(RowProblem), rowProblemLabel),
    ...labelsOf(Object.values(SaleType), saleTypeLabel),
    ...labelsOf(Object.values(SettingsPart), settingsPartLabel),
    ...labelsOf(Object.values(ShareMode), shareModeLabel),
    ...labelsOf(Object.values(TaskKind), taskLabel),
    ...labelsOf(Object.values(CostTiming), timingLabel),
  ];
  expect(labels.every((label) => label.length > 0)).toBe(true);
});

test('formats money, percentages, areas, and dates for the interface', () => {
  expect({
    area: formatArea(AREA_IN_SQUARE_DECIMETERS),
    date: formatDateTime('2026-12-09T09:00:00.000Z'),
    emptyArea: formatArea(null),
    emptyMoney: formatMoney(null),
    emptyPercent: formatPercent(null),
    money: formatMoney(AMOUNT_IN_CENTS),
    percent: formatPercent(RATE_IN_BASIS_POINTS),
  }).toEqual({
    area: '44,25 m²',
    date: '9 de dez. de 2026, 06:00',
    emptyArea: '',
    emptyMoney: '',
    emptyPercent: '',
    money: 'R$\u00A022.869,11',
    percent: '20,40%',
  });
});

test('reads and writes the amounts typed in forms', () => {
  expect({
    comma: parseCents('1234,5'),
    empty: centsToInput(null),
    grouped: parseCents('1.234,56'),
    invalid: parseCents('12.3456'),
    negative: parseCents('-1.05'),
    negativeInput: centsToInput(NEGATIVE_AMOUNT_IN_CENTS),
    percent: parseBasisPoints('20.4'),
    rateField: basisPointsToField(RATE_IN_BASIS_POINTS),
    thousands: parseCents('12.345'),
    whole: parseWholeNumber(' 12 '),
    wrongWhole: parseWholeNumber('1.5'),
  }).toEqual({
    comma: 123_450,
    empty: '',
    grouped: 123_456,
    invalid: null,
    negative: -105,
    negativeInput: '-1.05',
    percent: 2040,
    rateField: '20,40',
    thousands: 1_234_500,
    whole: 12,
    wrongWhole: null,
  });
});
