import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import { lotPhotoPath } from '#source/client/api/lots';
import { copy, openPhotosText, photoCaptionText, photoCounterText } from '#source/client/copy';
import { PhotoGallery } from '#source/client/design-system/photo-gallery';
import { formatLocalDay } from '#source/client/format';
import { lotTitle } from '#source/client/lot-summary';

const galleryLabels = {
  counter: photoCounterText,
  next: copy.nextPhoto,
  open: openPhotosText,
  original: copy.openOriginal,
  previous: copy.previousPhoto,
  title: copy.lotPhotos,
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
      photos={props.view.photos.map((photo, index) => ({
        alt: `${copy.lotPhoto} ${lotTitle(lot)}`,
        caption: photoCaptionText(photo.source, formatLocalDay(photo.readAt)),
        source: lotPhotoPath(props.view.opportunity.id, index),
      }))}
      route="photos"
    />
  );
}

type LotPhotosProps = {
  view: LotPageView;
};
