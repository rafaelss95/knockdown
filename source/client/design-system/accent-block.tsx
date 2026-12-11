import type { ReactNode } from 'react';
import { Box, BoxLook, BoxTone } from '#source/client/design-system/box.tsx';

export enum AccentTone {
  DANGER = 'danger',
  NEUTRAL = 'neutral',
  SUCCESS = 'success',
  WARNING = 'warning',
}

export function AccentBlock(props: AccentBlockProps): ReactNode {
  return (
    <Box look={BoxLook.ACCENT} tone={boxToneOf(props.tone)}>
      {props.children}
    </Box>
  );
}

function boxToneOf(tone: AccentTone): BoxTone {
  switch (tone) {
    case AccentTone.DANGER:
      return BoxTone.DANGER;
    case AccentTone.NEUTRAL:
      return BoxTone.NEUTRAL;
    case AccentTone.SUCCESS:
      return BoxTone.SUCCESS;
    case AccentTone.WARNING:
      return BoxTone.WARNING;
  }
}

type AccentBlockProps = {
  children: ReactNode;
  tone: AccentTone;
};
