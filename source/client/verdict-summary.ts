import type { LotAnalysis } from '#source/contract/shared';
import type { Judgment } from '#source/domain/verdict';
import { copy } from '#source/client/copy';
import { formatCalendarDate, formatMoney, formatPercent } from '#source/client/format';
import { stageLabel } from '#source/client/texts/group-labels';
import { missingInputLabel } from '#source/client/texts/lot-labels';
import { momentText, pessimisticLossText, stageWaitText } from '#source/client/texts/sentences';
import { caseSettings } from '#source/domain/scenario-cases';
import { Verdict } from '#source/domain/verdict';

export function verdictReason(judgment: Judgment, isTargetShown = true): string {
  switch (judgment.verdict) {
    case Verdict.AT_RISK:
      return judgment.isPessimisticLoss
        ? pessimisticLossText(formatMoney(-(judgment.pessimisticProfitInCents ?? 0)), caseSettings)
        : copy.verdict.riskReason;
    case Verdict.BELOW_TARGET:
    case Verdict.WORTHWHILE: {
      const reason = `${copy.verdict.return} ${formatPercent(judgment.returnOnTotalCostInBasisPoints)} ${copy.verdict.atBid} ${formatMoney(judgment.bidInCents)}`;
      return isTargetShown
        ? `${reason} · ${copy.verdict.target} ${formatPercent(judgment.targetReturnInBasisPoints)}`
        : reason;
    }
    case Verdict.INCOMPLETE:
      return incompleteReason(judgment);
    case Verdict.LOSS:
      return copy.verdict.lossReason;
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
    return copy.verdict.needsPrice;
  }
  if (judgment.missingInputs.length > 0) {
    const labels = judgment.missingInputs.map((missing) => missingInputLabel(missing));
    return `${copy.verdict.missing}: ${labels.join(', ')}`;
  }
  return copy.verdict.needsTarget;
}

type StageWait = Exclude<LotAnalysis['stageWait'], null>;
