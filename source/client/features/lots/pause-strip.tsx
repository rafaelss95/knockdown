import type { ReactNode } from 'react';
import { copy } from '#source/client/copy';
import { Callout } from '#source/client/design-system/callout';
import { IconKind } from '#source/client/design-system/icon';
import { Tone } from '#source/client/design-system/tone';

export function PauseStrip(): ReactNode {
  return (
    <Callout icon={IconKind.PAUSE} title={copy.pausedTitle} tone={Tone.WARNING}>
      {copy.pausedText}. {copy.defaultsNotice}
    </Callout>
  );
}
