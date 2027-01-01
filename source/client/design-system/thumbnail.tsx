import type { ReactNode } from 'react';
import { useState } from 'react';
import { ImageOffIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/thumbnail.css';

export function Thumbnail(props: ThumbnailProps): ReactNode {
  const [isBroken, setIsBroken] = useState(false);
  const source = isBroken ? null : props.source;
  return source == null || source.length === 0 ? (
    <span className="thumbnail" data-part="thumbnail" data-state={isBroken ? 'broken' : 'empty'}>
      <ImageOffIcon />
    </span>
  ) : (
    <img
      alt={props.alt}
      className="thumbnail"
      data-part="thumbnail"
      loading="lazy"
      onError={() => {
        setIsBroken(true);
      }}
      referrerPolicy="no-referrer"
      src={source}
    />
  );
}

type ThumbnailProps = { alt: string; source: string | null };
