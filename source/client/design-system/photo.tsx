import type { ReactNode, RefObject } from 'react';
import { useLayoutEffect, useRef, useState } from 'react';
import '#source/client/design-system/photo.css';

export enum PhotoLook {
  CONTAIN = 'contain',
  COVER = 'cover',
  FILL = 'fill',
}

enum PhotoState {
  READY = 'ready',
  REVEALED = 'revealed',
  WAITING = 'waiting',
}

const QUICK_LOAD_IN_MILLISECONDS = 150;
const loadedSources = new Set<string>();

export function Photo(props: PhotoProps): ReactNode {
  return <LoadingPhoto key={props.source} photo={props} />;
}

function LoadingPhoto({ photo }: LoadingPhotoProps): ReactNode {
  const { handleLoad, image, state } = usePhotoState(photo.source);
  return (
    <span className="photo" data-look={photo.look} data-part="photo" data-state={state}>
      {isWaiting(state) ? (
        <span aria-hidden="true" className="photo-wait">
          <span className="photo-wait-mark">{photo.waitMark}</span>
        </span>
      ) : null}
      <img
        alt={photo.alt}
        className="photo-image"
        loading={photo.isLazy === true ? 'lazy' : undefined}
        onError={() => {
          photo.onError();
        }}
        onLoad={handleLoad}
        ref={image}
        referrerPolicy="no-referrer"
        src={photo.source}
      />
    </span>
  );
}

function usePhotoState(source: string): LoadingState {
  const image = useRef<HTMLImageElement>(null);
  const startedAt = useRef(0);
  const [state, setState] = useState(
    loadedSources.has(source) ? PhotoState.READY : PhotoState.WAITING,
  );
  useLayoutEffect(() => {
    startedAt.current = performance.now();
    if (image.current?.complete === true && image.current.naturalWidth > 0) {
      setState(PhotoState.READY);
    }
  }, []);
  const handleLoad = (): void => {
    const isQuick = loadTime(source, startedAt.current) < QUICK_LOAD_IN_MILLISECONDS;
    loadedSources.add(source);
    setState((current) =>
      isQuick || !isWaiting(current) ? PhotoState.READY : PhotoState.REVEALED,
    );
  };
  return { handleLoad, image, state };
}

function loadTime(source: string, startedAt: number): number {
  const [entry] = performance.getEntriesByName(source, 'resource').slice(-1);
  return entry?.duration ?? performance.now() - startedAt;
}

function isWaiting(state: PhotoState): boolean {
  switch (state) {
    case PhotoState.READY:
    case PhotoState.REVEALED:
      return false;
    case PhotoState.WAITING:
      return true;
  }
}

type LoadingPhotoProps = { photo: PhotoProps };

type LoadingState = {
  handleLoad: () => void;
  image: RefObject<HTMLImageElement | null>;
  state: PhotoState;
};

type PhotoProps = {
  alt: string;
  isLazy?: boolean | undefined;
  look: PhotoLook;
  onError: () => void;
  source: string;
  waitMark: ReactNode;
};
