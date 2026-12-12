import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { verdictLabel } from '#source/client/copy';
import { Badge, BadgeTone } from '#source/client/design-system/badge';
import {
  DashedIcon,
  HammerIcon,
  StopIcon,
  TrendingDownIcon,
  TriangleIcon,
} from '#source/client/design-system/icon';
import { TextTone } from '#source/client/design-system/typography';
import { Verdict } from '#source/domain/verdict';

export function VerdictBadge(props: VerdictBadgeProps): ReactNode {
  return (
    <Badge icon={verdictIcon(props.verdict)} isStrong tone={badgeTone(props.verdict)}>
      {verdictLabel(props.verdict)}
    </Badge>
  );
}

export function verdictIcon(verdict: Verdict): IconComponent {
  switch (verdict) {
    case Verdict.AT_RISK:
      return TriangleIcon;
    case Verdict.BELOW_TARGET:
      return TrendingDownIcon;
    case Verdict.INCOMPLETE:
      return DashedIcon;
    case Verdict.LOSS:
      return StopIcon;
    case Verdict.WORTHWHILE:
      return HammerIcon;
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

type VerdictBadgeProps = { readonly verdict: Verdict };
