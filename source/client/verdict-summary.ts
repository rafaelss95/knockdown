import type { LotAnalysis } from '#source/contract/shared';
import type { Judgment } from '#source/domain/verdict';
import { formatCalendarDate, formatMoney, formatPercent } from '#source/client/format';
import { stageLabel } from '#source/client/texts/group-labels';
import { missingInputLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { momentText, pessimisticLossText, stageWaitText } from '#source/client/texts/sentences';
import { Verdict } from '#source/domain/verdict';

export function verdictReason(judgment: Judgment, isTargetShown = true): string {
  switch (judgment.verdict) {
    case Verdict.AT_RISK:
      return judgment.isPessimisticLoss
        ? pessimisticLossText(formatMoney(-(judgment.pessimisticProfitInCents ?? 0)))
        : screenCopy.verdict.riskReason;
    case Verdict.BELOW_TARGET: {
      const reason = `${screenCopy.verdict.return} ${formatPercent(judgment.returnOnTotalCostInBasisPoints)} ${screenCopy.verdict.atBid} ${formatMoney(judgment.bidInCents)}`;
      return isTargetShown
        ? `${reason} · ${screenCopy.verdict.target} ${formatPercent(judgment.targetReturnInBasisPoints)}`
        : reason;
    }
    case Verdict.INCOMPLETE:
      return incompleteReason(judgment);
    case Verdict.LOSS:
      return screenCopy.verdict.lossReason;
    case Verdict.WORTHWHILE: {
      const reason = `${screenCopy.verdict.return} ${formatPercent(judgment.returnOnTotalCostInBasisPoints)} ${screenCopy.verdict.atBid} ${formatMoney(judgment.bidInCents)}`;
      return isTargetShown
        ? `${reason} · ${screenCopy.verdict.target} ${formatPercent(judgment.targetReturnInBasisPoints)}`
        : reason;
    }
  }
}

export function stageWaitSummary(wait: StageWait): string {
  return stageWaitText(
    stageLabel(wait.worthwhileStageNumber),
    momentText(formatCalendarDate(wait.worthwhileStartsOn), wait.worthwhileStartsAt),
    stageLabel(wait.nextStageNumber),
    wait.gapInCents == null ? null : formatMoney(wait.gapInCents),
  );
}

export function signedPercent(basisPoints: number | null): string {
  const text = formatPercent(basisPoints);
  return basisPoints != null && basisPoints > 0 ? `+${text}` : text;
}

function incompleteReason(judgment: Judgment): string {
  if (judgment.bidInCents == null) {
    return screenCopy.verdict.needsPrice;
  }
  if (judgment.missingInputs.length > 0) {
    const labels = judgment.missingInputs.map((missing) => missingInputLabel(missing));
    return `${screenCopy.verdict.missing}: ${labels.join(', ')}`;
  }
  return screenCopy.verdict.needsTarget;
}

type StageWait = Exclude<LotAnalysis['stageWait'], null>;
