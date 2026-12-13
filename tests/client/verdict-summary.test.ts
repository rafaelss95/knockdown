import { expect, test } from 'vitest';
import { formatMoney } from '#source/client/format';
import { screenCopy } from '#source/client/texts/screen-copy';
import { pessimisticLossText } from '#source/client/texts/sentences';
import { verdictReason } from '#source/client/verdict-summary';
import { caseSettings } from '#source/domain/scenario-cases';
import { Verdict } from '#source/domain/verdict';

const LOSS_IN_CENTS = -207_411;

test('explains a risk to weigh by the pessimistic case or by the record', () => {
  const judgment = {
    bidInCents: 1,
    isPessimisticLoss: true,
    maximumBidInCents: null,
    missingInputs: [],
    pessimisticProfitInCents: LOSS_IN_CENTS,
    returnOnTotalCostInBasisPoints: null,
    targetReturnInBasisPoints: null,
    verdict: Verdict.AT_RISK,
  };
  expect(verdictReason(judgment)).toBe(
    pessimisticLossText(formatMoney(-LOSS_IN_CENTS), caseSettings),
  );
  expect(
    verdictReason({ ...judgment, isPessimisticLoss: false, pessimisticProfitInCents: null }),
  ).toBe(screenCopy.verdict.riskReason);
});
