import { expect, test } from 'vitest';
import { verdictReason } from '#source/client/verdict-summary';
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
  expect(verdictReason(judgment)).toMatch(
    /^Perde R\$\s2\.074,11 no cenário pessimista \(venda 10% menor e 6 meses a mais\)\.$/u,
  );
  expect(
    verdictReason({ ...judgment, isPessimisticLoss: false, pessimisticProfitInCents: null }),
  ).toMatch(/matrícula|edital/u);
});
