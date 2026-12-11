import type { ReactNode } from 'react';
import { verdictLabel } from '#source/client/copy.ts';
import { Badge, BadgeTone } from '#source/client/design-system/badge.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { TextTone } from '#source/client/design-system/typography.tsx';
import { Verdict } from '#source/domain/verdict.ts';

export function VerdictBadge(props: VerdictBadgeProps): ReactNode {
  return (
    <Badge icon={verdictIcon(props.verdict)} isStrong tone={badgeTone(props.verdict)}>
      {verdictLabel(props.verdict)}
    </Badge>
  );
}

export function verdictIcon(verdict: Verdict): IconKind {
  switch (verdict) {
    case Verdict.AT_RISK:
      return IconKind.TRIANGLE;
    case Verdict.BELOW_TARGET:
      return IconKind.TRENDING_DOWN;
    case Verdict.INCOMPLETE:
      return IconKind.DASHED;
    case Verdict.LOSS:
      return IconKind.STOP;
    case Verdict.WORTHWHILE:
      return IconKind.HAMMER;
  }
}

export function verdictTextTone(verdict: Verdict): TextTone {
  switch (verdict) {
    case Verdict.AT_RISK:
    case Verdict.BELOW_TARGET:
      return TextTone.HIGHLIGHT;
    case Verdict.INCOMPLETE:
      return TextTone.SOFT;
    case Verdict.LOSS:
      return TextTone.DANGER;
    case Verdict.WORTHWHILE:
      return TextTone.SUCCESS;
  }
}

function badgeTone(verdict: Verdict): BadgeTone {
  switch (verdict) {
    case Verdict.AT_RISK:
    case Verdict.BELOW_TARGET:
      return BadgeTone.WARNING;
    case Verdict.INCOMPLETE:
      return BadgeTone.NEUTRAL;
    case Verdict.LOSS:
      return BadgeTone.DANGER;
    case Verdict.WORTHWHILE:
      return BadgeTone.SUCCESS;
  }
}

type VerdictBadgeProps = {
  verdict: Verdict;
};
