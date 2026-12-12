import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import {
  Button,
  ButtonSize,
  ButtonTone,
  IconButton,
  IconButtonShape,
} from '#source/client/design-system/button';
import { Dialog } from '#source/client/design-system/dialog';
import { ArrowLeftIcon, ArrowRightIcon, GridIcon } from '#source/client/design-system/icon';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { TextLink } from '#source/client/design-system/text-link';
import { Paragraph, Text, TextSize, TextTone } from '#source/client/design-system/typography';
import '#source/client/design-system/photo-gallery.css';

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
  const photos = props.photos.filter((photo) => !brokenSources.has(photo.source));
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
  return (
    <div className="photo-gallery">
      <figure className="photo-cover">
        <img
          alt={shown.alt}
          className="photo-cover-image"
          onError={() => forget(shown.source)}
          referrerPolicy="no-referrer"
          src={shown.source}
        />
        <span className="photo-counter">
          <Text size={TextSize.CAPTION}>{counter}</Text>
        </span>
      </figure>
      <Dialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        route={props.route}
        title={props.labels.title}
        triggerIcon={GridIcon}
        triggerLabel={props.labels.open(photos.length)}
        triggerSize={ButtonSize.SMALL}
        triggerTone={ButtonTone.SECONDARY}
      >
        <Stack gap={Space.MEDIUM}>
          <img
            alt={shown.alt}
            className="photo-viewer-image"
            onError={() => forget(shown.source)}
            referrerPolicy="no-referrer"
            src={shown.source}
          />
          <Stack
            align={Alignment.CENTER}
            direction={Direction.ROW}
            gap={Space.SMALL}
            justify={Justification.BETWEEN}
          >
            {photos.length < BROWSABLE_COUNT ? null : (
              <IconButton
                icon={ArrowLeftIcon}
                label={props.labels.previous}
                onClick={() => step(-1)}
                shape={IconButtonShape.PILL}
              />
            )}
            <Stack align={Alignment.CENTER} gap={Space.XXSMALL}>
              <Text size={TextSize.SMALL}>{counter}</Text>
              <Paragraph size={TextSize.SMALL} tone={TextTone.SOFT}>
                {shown.caption}
              </Paragraph>
            </Stack>
            {photos.length < BROWSABLE_COUNT ? null : (
              <IconButton
                icon={ArrowRightIcon}
                label={props.labels.next}
                onClick={() => step(1)}
                shape={IconButtonShape.PILL}
              />
            )}
          </Stack>
          {photos.length < BROWSABLE_COUNT ? null : (
            <Stack direction={Direction.ROW} gap={Space.SMALL} isWrapped>
              {photos.map((photo, photoIndex) => (
                <Button
                  isPressed={photoIndex === index}
                  key={photo.source}
                  label={props.labels.counter(photoIndex + 1, photos.length)}
                  onClick={() => setShownIndex(photoIndex)}
                  size={ButtonSize.COMPACT}
                  tone={ButtonTone.SECONDARY}
                >
                  {String(photoIndex + 1)}
                </Button>
              ))}
            </Stack>
          )}
          {props.originalHref.length === 0 ? null : (
            <TextLink href={props.originalHref} isExternal size={TextSize.SMALL}>
              {props.labels.original}
            </TextLink>
          )}
        </Stack>
      </Dialog>
    </div>
  );
}

function keepNothing(): null {
  return null;
}

type GalleryPhoto = {
  alt: string;
  caption: string;
  source: string;
};

type GalleryLabels = {
  counter: (position: number, count: number) => string;
  next: string;
  open: (count: number) => string;
  original: string;
  previous: string;
  title: string;
};

type PhotoGalleryProps = {
  labels: GalleryLabels;
  originalHref: string;
  photos: readonly GalleryPhoto[];
  route: string;
};
