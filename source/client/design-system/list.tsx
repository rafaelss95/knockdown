import type { ReactNode } from 'react';
import { Space } from '#source/client/design-system/layout';
import '#source/client/design-system/list.css';

export enum DefinitionLook {
  CARD_COLUMNS = 'card-columns',
  DIVIDED = 'divided',
  GRID = 'grid',
  ROWS = 'rows',
  STACKED = 'stacked',
}

export enum ListLook {
  BOXED = 'boxed',
  CHIPS = 'chips',
  DIVIDED = 'divided',
  FLUSH = 'flush',
  LINKS = 'links',
  PLAIN = 'plain',
  TAGS = 'tags',
  TIMELINE = 'timeline',
}

export enum ListMarker {
  BULLET = 'bullet',
  NONE = 'none',
  NUMBER = 'number',
}

function isNumbered(marker: ListMarker): boolean {
  switch (marker) {
    case ListMarker.BULLET:
    case ListMarker.NONE:
      return false;
    case ListMarker.NUMBER:
      return true;
  }
}

export function List(props: ListProps): ReactNode {
  const marker = props.marker ?? ListMarker.NONE;
  const gap = props.gap ?? Space.SMALL;
  const look = props.look ?? ListLook.PLAIN;
  const role = props.isAnnounced === true ? 'alert' : undefined;
  return isNumbered(marker) ? (
    <ol className="list" data-gap={gap} data-look={look} data-marker={marker} role={role}>
      {props.children}
    </ol>
  ) : (
    <ul className="list" data-gap={gap} data-look={look} data-marker={marker} role={role}>
      {props.children}
    </ul>
  );
}

export function ListItem(props: ListItemProps): ReactNode {
  return <li className="list-item">{props.children}</li>;
}

export function DefinitionList(props: DefinitionListProps): ReactNode {
  return (
    <dl className="definition-list" data-look={props.look ?? DefinitionLook.STACKED}>
      {props.children}
    </dl>
  );
}

export function Definition(props: DefinitionProps): ReactNode {
  return (
    <div className="definition">
      <dt className="definition-term">{props.term}</dt>
      <dd className="definition-value">{props.children}</dd>
    </div>
  );
}

type ListProps = {
  readonly children: ReactNode;
  readonly gap?: Space | undefined;
  readonly isAnnounced?: boolean | undefined;
  readonly look?: ListLook | undefined;
  readonly marker?: ListMarker | undefined;
};

type ListItemProps = { readonly children: ReactNode };

type DefinitionListProps = {
  readonly children: ReactNode;
  readonly look?: DefinitionLook | undefined;
};

type DefinitionProps = { readonly children: ReactNode; readonly term: ReactNode };
