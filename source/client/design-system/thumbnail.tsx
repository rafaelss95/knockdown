import type { ReactNode } from 'react';
import { useState } from 'react';
import { ImageOffIcon } from '#source/client/design-system/icon';
import { Photo, PhotoLook } from '#source/client/design-system/photo';
import '#source/client/design-system/thumbnail.css';

export function Thumbnail(props: ThumbnailProps): ReactNode {
  const [isBroken, setIsBroken] = useState(false);
  const source = isBroken ? null : props.source;
  return source == null || source.length === 0 ? (
    <span className="thumbnail" data-part="thumbnail" data-state={isBroken ? 'broken' : 'empty'}>
      <ImageOffIcon />
    </span>
  ) : (
    <span className="thumbnail" data-part="thumbnail">
      <Photo
        alt={props.alt}
        isLazy
        look={PhotoLook.FILL}
        onError={() => {
          setIsBroken(true);
        }}
        source={source}
        waitMark={props.waitMark}
      />
    </span>
  );
}

type ThumbnailProps = { alt: string; source: string | null; waitMark: ReactNode };
