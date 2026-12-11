import type { ReactNode } from 'react';
import { useState } from 'react';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';

export function Thumbnail(props: ThumbnailProps): ReactNode {
  const [isBroken, setIsBroken] = useState(false);
  const source = isBroken ? null : props.source;
  return source == null || source.length === 0 ? (
    <span className="thumbnail" data-state={isBroken ? 'broken' : 'empty'}>
      <Icon kind={IconKind.IMAGE_OFF} />
    </span>
  ) : (
    <img
      alt={props.alt}
      className="thumbnail"
      loading="lazy"
      onError={() => setIsBroken(true)}
      referrerPolicy="no-referrer"
      src={source}
    />
  );
}

type ThumbnailProps = {
  alt: string;
  source: string | null;
};
