import type { ReactNode } from 'react';
import { copy } from '#source/client/copy.ts';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';

export function PauseStrip(): ReactNode {
  return (
    <p className="pause-strip">
      <Icon kind={IconKind.PAUSE} />
      <strong>{copy.pausedTitle}</strong>
      <span className="pause-text">
        {copy.pausedText}. {copy.defaultsNotice}
      </span>
    </p>
  );
}
