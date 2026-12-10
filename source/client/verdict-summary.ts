import type { LotAnalysis } from '#source/contract/shared.ts';
import type { Judgment } from '#source/domain/verdict.ts';
import {
  copy,
  missingInputLabel,
  momentText,
  pessimisticLossText,
  stageLabel,
  stageWaitText,
} from '#source/client/copy.ts';
import { formatCalendarDate, formatMoney, formatPercent } from '#source/client/format.ts';
import { caseSettings } from '#source/domain/scenario-cases.ts';
import { losesInPessimisticCase, Verdict } from '#source/domain/verdict.ts';

export enum VerdictTone {
  LOSS = 'loss',
  PROFIT = 'profit',
  QUIET = 'quiet',
  WARNING = 'warning',
}

export function verdictTone(verdict: Verdict): VerdictTone {
  switch (verdict) {
    case Verdict.AT_RISK:
    case Verdict.BELOW_TARGET: {
      return VerdictTone.WARNING;
    }
    case Verdict.INCOMPLETE: {
      return VerdictTone.QUIET;
    }
    case Verdict.LOSS: {
      return VerdictTone.LOSS;
    }
    case Verdict.WORTHWHILE: {
      return VerdictTone.PROFIT;
    }
  }
}

export function verdictReason(judgment: Judgment, isTargetShown = true): string {
  switch (judgment.verdict) {
    case Verdict.AT_RISK: {
      return losesInPessimisticCase(judgment)
        ? pessimisticLossText(
            formatMoney(-(judgment.pessimisticProfitInCents ?? 0)),
            caseSettings(),
          )
        : copy.verdictRiskReason;
    }
    case Verdict.BELOW_TARGET:
    case Verdict.WORTHWHILE: {
      const reason = `${copy.verdictReturn} ${formatPercent(judgment.returnOnTotalCostInBasisPoints)} ${copy.verdictAtBid} ${formatMoney(judgment.bidInCents)}`;
      return isTargetShown
        ? `${reason} · ${copy.verdictTarget} ${formatPercent(judgment.targetReturnInBasisPoints)}`
        : reason;
    }
    case Verdict.INCOMPLETE: {
      return incompleteReason(judgment);
    }
    case Verdict.LOSS: {
      return copy.verdictLossReason;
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
    return copy.verdictNeedsPrice;
  }
  if (judgment.missingInputs.length > 0) {
    const labels = judgment.missingInputs.map((missing) => missingInputLabel(missing));
    return `${copy.verdictMissing}: ${labels.join(', ')}`;
  }
  return copy.verdictNeedsTarget;
}

type StageWait = Exclude<LotAnalysis['stageWait'], null>;
