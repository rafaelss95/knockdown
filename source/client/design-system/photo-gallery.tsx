import type { ReactNode } from 'react';
import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { useEffect, useState } from 'react';
import {
  Button,
  ButtonLook,
  IconButton,
  IconButtonShape,
  ZoomButton,
} from '#source/client/design-system/button';
import { Dialog } from '#source/client/design-system/dialog';
import { ArrowLeftIcon, ArrowRightIcon, ZoomInIcon } from '#source/client/design-system/icon';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { Photo, PhotoLook } from '#source/client/design-system/photo';
import { TextLink } from '#source/client/design-system/text-link';
import '#source/client/design-system/photo-gallery.css';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize, TextWeight } from '#source/client/design-system/typography';
import {
  useAddressHold,
  useAskedValues,
  windowRoute,
} from '#source/client/design-system/window-route';

const FIRST_INDEX = 0;
const POSITION_PATTERN = /^[1-9]\d?$/u;
const BROWSABLE_COUNT = 2;
const keyOffsets: ReadonlyMap<string, number> = new Map([
  ['ArrowLeft', -1],
  ['ArrowRight', 1],
]);

export function PhotoGallery(props: PhotoGalleryProps): ReactNode {
  const { labels } = props;
  const askedIndex = photoIndexIn(useAskedValues(props.route));
  const { forget, photos, probe } = useLoadedPhotos(props);
  const viewer = useViewer(photos.length, askedIndex, probe != null);
  const { index, isOpen, setIsOpen, setShownIndex, step } = viewer;
  const shown = photos[index] ?? null;
  if (shown == null) {
    return null;
  }
  const counter = labels.counter(index + 1, photos.length);
  return (
    <div className="photo-gallery">
      {probe}
      {viewer.isAwaiting ? <AddressHold /> : null}
      <ZoomButton
        label={labels.open(photos.length)}
        onClick={() => {
          setIsOpen(true);
        }}
      >
        <ShownPhoto
          look={PhotoLook.COVER}
          onError={forget}
          photo={shown}
          waitMark={props.waitMark}
        />
        <ZoomBadge text={labels.zoom} />
        <PhotoCounter text={counter} />
      </ZoomButton>
      <Dialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        route={photoRoute(props.route, index)}
        title={labels.title}
      >
        <PhotoViewer
          gallery={props}
          index={index}
          onChoose={setShownIndex}
          onError={forget}
          onStep={step}
          photos={photos}
          shown={shown}
        />
      </Dialog>
    </div>
  );
}

function AddressHold(): ReactNode {
  useAddressHold();
  return null;
}

function PhotoViewer(props: PhotoViewerProps): ReactNode {
  const { gallery, index, photos, shown } = props;
  const { labels } = gallery;
  const isBrowsable = photos.length >= BROWSABLE_COUNT;
  return (
    <Stack gap={Space.MEDIUM}>
      <figure className="photo-viewer">
        <ShownPhoto
          look={PhotoLook.CONTAIN}
          onError={props.onError}
          photo={shown}
          waitMark={gallery.waitMark}
        />
        {isBrowsable ? <PhotoSteps labels={labels} onStep={props.onStep} /> : null}
        <PhotoCounter text={labels.counter(index + 1, photos.length)} />
      </figure>
      <PhotoCaption
        caption={shown.caption}
        label={labels.original}
        originalHref={gallery.originalHref}
      />
      {isBrowsable ? (
        <PhotoNumbers index={index} labels={labels} onChoose={props.onChoose} photos={photos} />
      ) : null}
    </Stack>
  );
}

function useLoadedPhotos({ candidates, photos }: PhotoGalleryProps): LoadedPhotos {
  const [brokenSources, setBrokenSources] = useState<ReadonlySet<string>>(new Set());
  const [foundCount, setFoundCount] = useState(0);
  const [isSearchOver, setIsSearchOver] = useState(false);
  const probed = isSearchOver ? null : (candidates[foundCount] ?? null);
  return {
    forget: (source): void => {
      setBrokenSources((current) => new Set([...current, source]));
    },
    photos: [photos, candidates.slice(0, foundCount)]
      .flat()
      .filter((photo) => !brokenSources.has(photo.source)),
    probe:
      probed == null ? null : (
        <img
          alt=""
          data-part="photo-probe"
          hidden
          key={probed.source}
          onError={() => {
            setIsSearchOver(true);
          }}
          onLoad={() => {
            setFoundCount((count) => count + 1);
          }}
          referrerPolicy="no-referrer"
          src={probed.source}
        />
      ),
  };
}

function photoIndexIn(asked: ReadonlyArray<string> | null): number | null {
  if (asked == null) {
    return null;
  }
  const text = asked.length === 0 ? String(FIRST_INDEX + 1) : asked.join('');
  return POSITION_PATTERN.test(text) ? numberFrom(text) - 1 : null;
}

function photoRoute(name: string, index: number): string {
  return index === FIRST_INDEX ? name : windowRoute(name, String(index + 1));
}

function useViewer(photoCount: number, askedIndex: number | null, isSearching: boolean): Viewer {
  const [isOpen, setIsOpen] = useState(askedIndex != null && askedIndex < photoCount);
  const [awaitedIndex, setAwaitedIndex] = useState(isOpen ? null : askedIndex);
  const shown = useShownIndex(isOpen, photoCount, isOpen ? askedIndex : null);
  if (awaitedIndex != null && awaitedIndex < photoCount) {
    setAwaitedIndex(null);
    shown.setShownIndex(awaitedIndex);
    setIsOpen(true);
  } else if (awaitedIndex != null && !isSearching) {
    setAwaitedIndex(null);
  }
  return {
    ...shown,
    isAwaiting: awaitedIndex != null,
    isOpen,
    setIsOpen: (isNowOpen): void => {
      setAwaitedIndex(null);
      setIsOpen(isNowOpen);
    },
  };
}

function useShownIndex(isOpen: boolean, photoCount: number, askedIndex: number | null): ShownIndex {
  const [shownIndex, setShownIndex] = useState(askedIndex ?? FIRST_INDEX);
  const index = Math.min(shownIndex, Math.max(photoCount - 1, FIRST_INDEX));
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const move = (event: KeyboardEvent): void => {
      const offset = keyOffsets.get(event.key) ?? 0;
      if (offset === 0) {
        return;
      }
      setShownIndex((current) => (photoCount + current + offset) % Math.max(photoCount, 1));
    };
    document.addEventListener('keydown', move, { capture: true });
    return (): void => {
      document.removeEventListener('keydown', move, { capture: true });
    };
  }, [isOpen, photoCount]);
  return {
    index,
    setShownIndex,
    step: (offset): void => {
      setShownIndex((photoCount + index + offset) % Math.max(photoCount, 1));
    },
  };
}

function ShownPhoto(props: ShownPhotoProps): ReactNode {
  const { alt, source } = props.photo;
  return (
    <Photo
      alt={alt}
      look={props.look}
      onError={() => {
        props.onError(source);
      }}
      source={source}
      waitMark={props.waitMark}
    />
  );
}

function PhotoCounter(props: PhotoCounterProps): ReactNode {
  return (
    <span className="photo-badge" data-side="end">
      <Text size={TextSize.CAPTION}>{props.text}</Text>
    </span>
  );
}

function ZoomBadge(props: PhotoCounterProps): ReactNode {
  return (
    <span className="photo-badge" data-side="start">
      <Text icon={ZoomInIcon} size={TextSize.CAPTION}>
        {props.text}
      </Text>
    </span>
  );
}

function PhotoSteps(props: PhotoStepsProps): ReactNode {
  return (
    <>
      <span className="photo-step" data-side="start">
        <IconButton
          icon={ArrowLeftIcon}
          label={props.labels.previous}
          onClick={() => {
            props.onStep(-1);
          }}
          shape={IconButtonShape.PILL}
        />
      </span>
      <span className="photo-step" data-side="end">
        <IconButton
          icon={ArrowRightIcon}
          label={props.labels.next}
          onClick={() => {
            props.onStep(1);
          }}
          shape={IconButtonShape.PILL}
        />
      </span>
    </>
  );
}

function PhotoCaption(props: PhotoCaptionProps): ReactNode {
  return (
    <Stack
      align={Alignment.BASELINE}
      direction={Direction.ROW}
      gap={Space.SMALL}
      isWrapped
      justify={Justification.BETWEEN}
    >
      <Paragraph size={TextSize.SMALL} tone={Emphasis.SOFT}>
        {props.caption}
      </Paragraph>
      {props.originalHref.length === 0 ? null : (
        <TextLink
          href={props.originalHref}
          isExternal
          size={TextSize.SMALL}
          tone={Tone.ACCENT}
          weight={TextWeight.SEMIBOLD}
        >
          {props.label} →
        </TextLink>
      )}
    </Stack>
  );
}

function PhotoNumbers(props: PhotoNumbersProps): ReactNode {
  return (
    <Stack direction={Direction.ROW} gap={Space.SMALL} isWrapped>
      {props.photos.map((photo, photoIndex) => (
        <Button
          isPressed={photoIndex === props.index}
          key={photo.source}
          label={props.labels.counter(photoIndex + 1, props.photos.length)}
          look={ButtonLook.SECONDARY}
          onClick={() => {
            props.onChoose(photoIndex);
          }}
        >
          {String(photoIndex + 1)}
        </Button>
      ))}
    </Stack>
  );
}

type GalleryLabels = {
  counter: (position: number, count: number) => string;
  next: string;
  open: (count: number) => string;
  original: string;
  previous: string;
  title: string;
  zoom: string;
};

export type GalleryPhoto = { alt: string; caption: string; source: string };

type LoadedPhotos = {
  forget: (source: string) => void;
  photos: ReadonlyArray<GalleryPhoto>;
  probe: ReactNode;
};

type PhotoCaptionProps = { caption: string; label: string; originalHref: string };

type PhotoCounterProps = { text: string };

type PhotoGalleryProps = {
  candidates: ReadonlyArray<GalleryPhoto>;
  labels: GalleryLabels;
  originalHref: string;
  photos: ReadonlyArray<GalleryPhoto>;
  route: string;
  waitMark: ReactNode;
};

type PhotoNumbersProps = {
  index: number;
  labels: GalleryLabels;
  onChoose: (index: number) => void;
  photos: ReadonlyArray<GalleryPhoto>;
};

type PhotoStepsProps = { labels: GalleryLabels; onStep: (offset: number) => void };

type PhotoViewerProps = {
  gallery: PhotoGalleryProps;
  index: number;
  onChoose: (index: number) => void;
  onError: (source: string) => void;
  onStep: (offset: number) => void;
  photos: ReadonlyArray<GalleryPhoto>;
  shown: GalleryPhoto;
};

type ShownIndex = {
  index: number;
  setShownIndex: (index: number) => void;
  step: (offset: number) => void;
};

type ShownPhotoProps = {
  look: PhotoLook;
  onError: (source: string) => void;
  photo: GalleryPhoto;
  waitMark: ReactNode;
};

type Viewer = {
  index: number;
  isAwaiting: boolean;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  setShownIndex: (index: number) => void;
  step: (offset: number) => void;
};
