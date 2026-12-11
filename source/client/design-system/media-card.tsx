import type { ReactNode } from 'react';
import { useState } from 'react';
import type { CoverCheckChoice } from '#source/client/design-system/cover-check';
import { CoverCheck, CoverCheckLook } from '#source/client/design-system/cover-check';
import { CoverLink } from '#source/client/design-system/cover-link';
import { ImageOffIcon } from '#source/client/design-system/icon';
import { Text, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography';

export function CardGrid(props: CardGridProps): ReactNode {
  return <ul className="card-grid">{props.children}</ul>;
}

export function MediaCard(props: MediaCardProps): ReactNode {
  const [isBroken, setIsBroken] = useState(false);
  const source = isBroken ? null : props.photo.source;
  const { selection } = props;
  return (
    <li className="media-card" data-selected={selection?.isChecked === true ? 'true' : undefined}>
      {selection == null ? (
        <CoverLink href={props.href} label={props.label} />
      ) : (
        <CoverCheck
          isChecked={selection.isChecked}
          label={selection.label}
          look={CoverCheckLook.CARD}
          onChange={(isChecked) => selection.onChange(isChecked)}
        />
      )}
      <div className="media-card-photo">
        {source == null || source.length === 0 ? (
          <span className="media-card-missing">
            <ImageOffIcon />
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
  label: string;
  photo: MediaCardPhoto;
  selection?: CoverCheckChoice | null | undefined;
};

type MediaCardPhoto = {
  alt: string;
  missingText: string;
  source: string | null;
};

type MediaCardFooterProps = {
  children: ReactNode;
};
