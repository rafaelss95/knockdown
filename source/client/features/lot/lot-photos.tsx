import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import { copy, openPhotosText, photoCaptionText, photoCounterText } from '#source/client/copy';
import { PhotoGallery } from '#source/client/design-system/photo-gallery';
import { formatLocalDay } from '#source/client/format';
import { lotTitle } from '#source/client/lot-summary';

const galleryLabels = {
  counter: photoCounterText,
  next: copy.photo.next,
  open: openPhotosText,
  original: copy.lot.openOriginal,
  previous: copy.photo.previous,
  title: copy.photo.title,
};

export function LotPhotos(props: LotPhotosProps): ReactNode {
  const { lot } = props.view.opportunity;
  if (props.view.photos.length === 0) {
    return null;
  }
  return (
    <PhotoGallery
      labels={galleryLabels}
      originalHref={lot.link}
      photos={props.view.photos.map((photo) => ({
        alt: `${copy.photo.caption} ${lotTitle(lot)}`,
        caption: photoCaptionText(photo.source, formatLocalDay(photo.readAt)),
        source: photo.link,
      }))}
      route="photos"
    />
  );
}

type LotPhotosProps = {
  view: LotPageView;
};
