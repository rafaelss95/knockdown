import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import type { TextColor } from '#source/client/design-system/tone';
import { Badge } from '#source/client/design-system/badge';
import {
  DashedIcon,
  HammerIcon,
  StopIcon,
  TrendingDownIcon,
  TriangleIcon,
} from '#source/client/design-system/icon';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { verdictLabel } from '#source/client/texts/group-labels';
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

export function verdictTextTone(verdict: Verdict): TextColor {
  switch (verdict) {
    case Verdict.AT_RISK:
    case Verdict.BELOW_TARGET:
      return Tone.WARNING;
    case Verdict.INCOMPLETE:
      return Emphasis.SOFT;
    case Verdict.LOSS:
      return Tone.DANGER;
    case Verdict.WORTHWHILE:
      return Tone.SUCCESS;
  }
}

function badgeTone(verdict: Verdict): Tone {
  switch (verdict) {
    case Verdict.AT_RISK:
    case Verdict.BELOW_TARGET:
      return Tone.WARNING;
    case Verdict.INCOMPLETE:
      return Tone.NEUTRAL;
    case Verdict.LOSS:
      return Tone.DANGER;
    case Verdict.WORTHWHILE:
      return Tone.SUCCESS;
  }
}

type VerdictBadgeProps = { verdict: Verdict };
