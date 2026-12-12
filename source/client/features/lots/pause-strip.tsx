import type { ReactNode } from 'react';
import { copy } from '#source/client/copy';
import { Callout } from '#source/client/design-system/callout';
import { PauseIcon } from '#source/client/design-system/icon';
import { Tone } from '#source/client/design-system/tone';
import { screenCopy } from '#source/client/texts/screen-copy';

export function PauseStrip(): ReactNode {
  return (
    <Callout icon={PauseIcon} title={copy.funnel.pausedTitle} tone={Tone.WARNING}>
      {copy.funnel.pausedText}. {screenCopy.assumption.defaultsNotice}
    </Callout>
  );
}
