import type { ReactNode } from 'react';
import { copy } from '#source/client/copy';
import { Callout } from '#source/client/design-system/callout';
import { PauseIcon } from '#source/client/design-system/icon';
import { Tone } from '#source/client/design-system/tone';

export function PauseStrip(): ReactNode {
  return (
    <Callout icon={PauseIcon} title={copy.pipeline.pausedTitle} tone={Tone.WARNING}>
      {copy.pipeline.pausedText}. {copy.assumption.defaultsNotice}
    </Callout>
  );
}
