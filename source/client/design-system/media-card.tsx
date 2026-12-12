import type { ReactNode } from 'react';
import { useState } from 'react';
import type { StretchedCheckboxChoice } from '#source/client/design-system/stretched-checkbox';
import { ImageOffIcon } from '#source/client/design-system/icon';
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
          <img
            alt={props.photo.alt}
            className="media-card-image"
            loading="lazy"
            onError={() => {
              setIsBroken(true);
            }}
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

type CardGridProps = { children: ReactNode };

type MediaCardProps = {
  children: ReactNode;
  chip?: string | null | undefined;
  href: string;
  label: string;
  photo: MediaCardPhoto;
  selection?: StretchedCheckboxChoice | null | undefined;
};

type MediaCardPhoto = { alt: string; missingText: string; source: string | null };

type MediaCardFooterProps = { children: ReactNode };
