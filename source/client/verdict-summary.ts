import type { Judgment } from "#source/domain/verdict.ts";
import { copy, missingInputLabel } from "#source/client/copy.ts";
import { formatMoney, formatPercent } from "#source/client/format.ts";
import { Verdict } from "#source/domain/verdict.ts";

export enum VerdictTone {
  LOSS = "loss",
  PROFIT = "profit",
  QUIET = "quiet",
  WARNING = "warning",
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

export function verdictReason(judgment: Judgment): string {
  switch (judgment.verdict) {
    case Verdict.AT_RISK: {
      return copy.verdictRiskReason;
    }
    case Verdict.BELOW_TARGET:
    case Verdict.WORTHWHILE: {
      return `${copy.verdictReturn} ${formatPercent(judgment.returnOnTotalCostInBasisPoints)} ${copy.verdictAtBid} ${formatMoney(judgment.bidInCents)} · ${copy.verdictTarget} ${formatPercent(judgment.targetReturnInBasisPoints)}`;
    }
    case Verdict.INCOMPLETE: {
      return incompleteReason(judgment);
    }
    case Verdict.LOSS: {
      return copy.verdictLossReason;
    }
  }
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
    return `${copy.verdictMissing}: ${labels.join(", ")}`;
  }
  return copy.verdictNeedsTarget;
}
