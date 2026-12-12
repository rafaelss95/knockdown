import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import {
  Button,
  ButtonSize,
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
import { TextLink } from '#source/client/design-system/text-link';
import '#source/client/design-system/photo-gallery.css';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize, TextWeight } from '#source/client/design-system/typography';

const FIRST_INDEX = 0;
const BROWSABLE_COUNT = 2;
const keyOffsets: ReadonlyMap<string, number> = new Map([
  ['ArrowLeft', -1],
  ['ArrowRight', 1],
]);

export function PhotoGallery(props: PhotoGalleryProps): ReactNode {
  const [brokenSources, setBrokenSources] = useState<ReadonlySet<string>>(new Set());
  const [shownIndex, setShownIndex] = useState(FIRST_INDEX);
  const [isOpen, setIsOpen] = useState(false);
  const [foundCount, setFoundCount] = useState(0);
  const [isSearchOver, setIsSearchOver] = useState(false);
  const probed = isSearchOver ? null : (props.candidates[foundCount] ?? null);
  const photos = [props.photos, props.candidates.slice(0, foundCount)]
    .flat()
    .filter((photo) => !brokenSources.has(photo.source));
  const index = Math.min(shownIndex, Math.max(photos.length - 1, FIRST_INDEX));
  const shown = photos[index] ?? null;
  const step = (offset: number): void => {
    setShownIndex((photos.length + index + offset) % Math.max(photos.length, 1));
  };
  useEffect(() => {
    if (!isOpen) {
      return keepNothing;
    }
    const move = (event: KeyboardEvent): void => {
      const offset = keyOffsets.get(event.key) ?? 0;
      if (offset === 0) {
        return;
      }
      setShownIndex((current) => (photos.length + current + offset) % Math.max(photos.length, 1));
    };
    document.addEventListener('keydown', move);
    return () => {
      document.removeEventListener('keydown', move);
    };
  }, [isOpen, photos.length]);
  if (shown == null) {
    return null;
  }
  const forget = (source: string): void => {
    setBrokenSources((current) => new Set([...current, source]));
  };
  const counter = props.labels.counter(index + 1, photos.length);
  const isBrowsable = photos.length >= BROWSABLE_COUNT;
  return (
    <div className="photo-gallery">
      {probed == null ? null : (
        <img
          alt=""
          className="photo-probe"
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
      )}
      <ZoomButton
        label={props.labels.open(photos.length)}
        onClick={() => {
          setIsOpen(true);
        }}
      >
        <img
          alt={shown.alt}
          className="photo-image"
          data-fit="cover"
          onError={() => {
            forget(shown.source);
          }}
          referrerPolicy="no-referrer"
          src={shown.source}
        />
        <span className="photo-badge" data-side="start">
          <Text icon={ZoomInIcon} size={TextSize.CAPTION}>
            {props.labels.zoom}
          </Text>
        </span>
        <span className="photo-badge" data-side="end">
          <Text size={TextSize.CAPTION}>{counter}</Text>
        </span>
      </ZoomButton>
      <Dialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        route={props.route}
        title={props.labels.title}
      >
        <Stack gap={Space.MEDIUM}>
          <figure className="photo-viewer">
            <img
              alt={shown.alt}
              className="photo-image"
              data-fit="contain"
              onError={() => {
                forget(shown.source);
              }}
              referrerPolicy="no-referrer"
              src={shown.source}
            />
            {isBrowsable ? (
              <span className="photo-step" data-side="start">
                <IconButton
                  icon={ArrowLeftIcon}
                  label={props.labels.previous}
                  onClick={() => {
                    step(-1);
                  }}
                  shape={IconButtonShape.PILL}
                />
              </span>
            ) : null}
            {isBrowsable ? (
              <span className="photo-step" data-side="end">
                <IconButton
                  icon={ArrowRightIcon}
                  label={props.labels.next}
                  onClick={() => {
                    step(1);
                  }}
                  shape={IconButtonShape.PILL}
                />
              </span>
            ) : null}
            <span className="photo-badge" data-side="end">
              <Text size={TextSize.CAPTION}>{counter}</Text>
            </span>
          </figure>
          <Stack
            align={Alignment.BASELINE}
            direction={Direction.ROW}
            gap={Space.SMALL}
            isWrapped
            justify={Justification.BETWEEN}
          >
            <Paragraph size={TextSize.SMALL} tone={Emphasis.SOFT}>
              {shown.caption}
            </Paragraph>
            {props.originalHref.length === 0 ? null : (
              <TextLink
                href={props.originalHref}
                isExternal
                size={TextSize.SMALL}
                tone={Tone.ACCENT}
                weight={TextWeight.SEMIBOLD}
              >
                {props.labels.original} →
              </TextLink>
            )}
          </Stack>
          {isBrowsable ? (
            <Stack direction={Direction.ROW} gap={Space.SMALL} isWrapped>
              {photos.map((photo, photoIndex) => (
                <Button
                  isPressed={photoIndex === index}
                  key={photo.source}
                  label={props.labels.counter(photoIndex + 1, photos.length)}
                  look={ButtonLook.SECONDARY}
                  onClick={() => {
                    setShownIndex(photoIndex);
                  }}
                  size={ButtonSize.COMPACT}
                >
                  {String(photoIndex + 1)}
                </Button>
              ))}
            </Stack>
          ) : null}
        </Stack>
      </Dialog>
    </div>
  );
}

function keepNothing(): null {
  return null;
}

export type GalleryPhoto = { alt: string; caption: string; source: string };

type GalleryLabels = {
  counter: (position: number, count: number) => string;
  next: string;
  open: (count: number) => string;
  original: string;
  previous: string;
  title: string;
  zoom: string;
};

type PhotoGalleryProps = {
  candidates: readonly GalleryPhoto[];
  labels: GalleryLabels;
  originalHref: string;
  photos: readonly GalleryPhoto[];
  route: string;
};
