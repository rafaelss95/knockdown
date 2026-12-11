import type { ReactNode } from 'react';
import { useState } from 'react';
import { CoverLink } from '#source/client/design-system/cover-link.tsx';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
import { Text, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography.tsx';

export function CardGrid(props: CardGridProps): ReactNode {
  return <ul className="card-grid">{props.children}</ul>;
}

export function MediaCard(props: MediaCardProps): ReactNode {
  const [isBroken, setIsBroken] = useState(false);
  const source = isBroken ? null : props.photo.source;
  return (
    <li className="media-card" data-selected={props.isSelected === true ? 'true' : undefined}>
      <CoverLink href={props.href} label={props.label} />
      <div className="media-card-photo">
        {source == null || source.length === 0 ? (
          <span className="media-card-missing">
            <Icon kind={IconKind.IMAGE_OFF} />
            <Text size={TextSize.SMALL} tone={TextTone.SOFT} weight={TextWeight.MEDIUM}>
              {props.photo.missingText}
            </Text>
          </span>
        ) : (
          <img
            alt={props.photo.alt}
            className="media-card-image"
            loading="lazy"
            onError={() => setIsBroken(true)}
            referrerPolicy="no-referrer"
            src={source}
          />
        )}
        {props.chip == null ? null : <span className="media-card-chip">{props.chip}</span>}
      </div>
      <div className="media-card-body">{props.children}</div>
    </li>
  );
}

export function MediaCardFooter(props: MediaCardFooterProps): ReactNode {
  return <div className="media-card-footer">{props.children}</div>;
}

type CardGridProps = {
  children: ReactNode;
};

type MediaCardProps = {
  children: ReactNode;
  chip?: string | null | undefined;
  href: string;
  isSelected?: boolean | undefined;
  label: string;
  photo: MediaCardPhoto;
};

type MediaCardPhoto = {
  alt: string;
  missingText: string;
  source: string | null;
};

type MediaCardFooterProps = {
  children: ReactNode;
};
