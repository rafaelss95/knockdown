import type { ReactNode } from 'react';
import { copy } from '#source/client/copy.ts';
import { Callout, CalloutTone } from '#source/client/design-system/callout.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';

export function PauseStrip(): ReactNode {
  return (
    <Callout icon={IconKind.PAUSE} title={copy.pausedTitle} tone={CalloutTone.WARNING}>
      {copy.pausedText}. {copy.defaultsNotice}
    </Callout>
  );
}
