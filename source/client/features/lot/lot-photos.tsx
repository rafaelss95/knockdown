import type { ReactNode } from 'react';
import type { GalleryPhoto } from '#source/client/design-system/photo-gallery';
import type { LotPageView } from '#source/contract/api';
import { copy } from '#source/client/copy';
import { PhotoGallery } from '#source/client/design-system/photo-gallery';
import { HammerMark } from '#source/client/features/common/brand-mark';
import { formatLocalDay } from '#source/client/format';
import { lotTitle } from '#source/client/lot-summary';
import { screenCopy } from '#source/client/texts/screen-copy';
import { openPhotosText, photoCaptionText, photoCounterText } from '#source/client/texts/sentences';
import { WindowName } from '#source/contract/app-addresses';

export const galleryLabels = {
  counter: photoCounterText,
  next: screenCopy.photo.next,
  open: openPhotosText,
  original: copy.lot.openOriginal,
  previous: screenCopy.photo.previous,
  title: screenCopy.photo.title,
  zoom: screenCopy.photo.zoom,
};

export function LotPhotos(props: LotPhotosProps): ReactNode {
  const { lot } = props.view.opportunity;
  const galleryPhoto = (photo: LotPhoto): GalleryPhoto => ({
    alt: `${screenCopy.photo.caption} ${lotTitle(lot)}`,
    caption: photoCaptionText(photo.source, formatLocalDay(photo.readAt)),
    source: photo.link,
  });
  return (
    <PhotoGallery
      candidates={props.view.photoCandidates.map(galleryPhoto)}
      labels={galleryLabels}
      originalHref={lot.link}
      photos={props.view.photos.map(galleryPhoto)}
      route={WindowName.PHOTOS}
      waitMark={<HammerMark />}
    />
  );
}

type LotPhoto = LotPageView['photos'][number];

type LotPhotosProps = { view: LotPageView };
