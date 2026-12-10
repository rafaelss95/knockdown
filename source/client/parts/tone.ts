import { BadgeTone } from "#source/client/components/badge.tsx";
import { BidStatus } from "#source/domain/bid.ts";
import { Verdict } from "#source/domain/verdict.ts";

export function bidStatusTone(status: BidStatus): BadgeTone {
  switch (status) {
    case BidStatus.WON: {
      return BadgeTone.GREEN;
    }
    case BidStatus.LOST: {
      return BadgeTone.RED;
    }
    case BidStatus.OUTBID: {
      return BadgeTone.GOLD;
    }
    case BidStatus.PLACED: {
      return BadgeTone.NEUTRAL;
    }
    case BidStatus.PLANNED: {
      return BadgeTone.NEUTRAL;
    }
    case BidStatus.WITHDRAWN: {
      return BadgeTone.NEUTRAL;
    }
  }
}

export function verdictTone(verdict: Verdict): BadgeTone {
  switch (verdict) {
    case Verdict.WORTHWHILE: {
      return BadgeTone.PROFIT;
    }
    case Verdict.AT_RISK: {
      return BadgeTone.WARNING;
    }
    case Verdict.BELOW_TARGET: {
      return BadgeTone.WARNING;
    }
    case Verdict.INCOMPLETE: {
      return BadgeTone.NEUTRAL;
    }
    case Verdict.LOSS: {
      return BadgeTone.LOSS;
    }
  }
}

export function verdictWordTone(verdict: Verdict): string {
  switch (verdict) {
    case Verdict.WORTHWHILE: {
      return "profit";
    }
    case Verdict.LOSS: {
      return "loss";
    }
    case Verdict.AT_RISK:
    case Verdict.BELOW_TARGET: {
      return "warning";
    }
    case Verdict.INCOMPLETE: {
      return "text";
    }
  }
}
