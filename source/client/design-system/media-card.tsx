import type { ReactNode } from 'react';
import { useState } from 'react';
import type { CheckChoice } from '#source/client/design-system/stretched-checkbox';
import { ImageOffIcon } from '#source/client/design-system/icon';
import { Photo, PhotoLook } from '#source/client/design-system/photo';
import {
  StretchedCheckbox,
  StretchedCheckboxLook,
} from '#source/client/design-system/stretched-checkbox';
import { StretchedLink } from '#source/client/design-system/stretched-link';
import '#source/client/design-system/media-card.css';
import '#source/client/design-system/stretched-link.css';
import { Emphasis } from '#source/client/design-system/tone';
import { Text, TextSize, TextWeight } from '#source/client/design-system/typography';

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
        <StretchedLink href={props.href} label={props.label} />
      ) : (
        <StretchedCheckbox
          isChecked={selection.isChecked}
          label={selection.label}
          look={StretchedCheckboxLook.CARD}
          onChange={(isChecked) => {
            selection.onChange(isChecked);
          }}
        />
      )}
      <div className="media-card-photo">
        {source == null || source.length === 0 ? (
          <span className="media-card-missing">
            <ImageOffIcon />
            <Text size={TextSize.SMALL} tone={Emphasis.SOFT} weight={TextWeight.MEDIUM}>
              {props.photo.missingText}
            </Text>
          </span>
        ) : (
          <span className="media-card-image">
            <Photo
              alt={props.photo.alt}
              isLazy
              look={PhotoLook.FILL}
              onError={() => {
                setIsBroken(true);
              }}
              source={source}
              waitMark={props.photo.waitMark}
            />
          </span>
        )}
        {props.chip == null ? null : <span className="media-card-chip">{props.chip}</span>}
      </div>
      <div className="media-card-body">
        <div className="media-card-text">{props.children}</div>
        <div className="media-card-footer">{props.footer}</div>
      </div>
    </li>
  );
}

type CardGridProps = { children: ReactNode };

type MediaCardPhoto = {
  alt: string;
  missingText: string;
  source: string | null;
  waitMark: ReactNode;
};

type MediaCardProps = {
  children: ReactNode;
  chip?: string | null | undefined;
  footer: ReactNode;
  href: string;
  label: string;
  photo: MediaCardPhoto;
  selection?: CheckChoice | null | undefined;
};
