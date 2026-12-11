import type { ReactNode } from 'react';
import { Space } from '#source/client/design-system/layout.tsx';

export enum ListMarker {
  BULLET = 'bullet',
  NONE = 'none',
  NUMBER = 'number',
}

export function List(props: ListProps): ReactNode {
  const marker = props.marker ?? ListMarker.NONE;
  const gap = props.gap ?? Space.SMALL;
  const divider = props.isDivided === true ? 'true' : undefined;
  const role = props.isAlert === true ? 'alert' : undefined;
  return marker === ListMarker.NUMBER ? (
    <ol className="list" data-divided={divider} data-gap={gap} data-marker={marker} role={role}>
      {props.children}
    </ol>
  ) : (
    <ul className="list" data-divided={divider} data-gap={gap} data-marker={marker} role={role}>
      {props.children}
    </ul>
  );
}

export function ListItem(props: ListItemProps): ReactNode {
  return <li className="list-item">{props.children}</li>;
}

export function DefinitionList(props: DefinitionListProps): ReactNode {
  return (
    <dl
      className="definition-list"
      data-columns={props.isGrid === true ? 'true' : undefined}
      data-divided={props.isDivided === true ? 'true' : undefined}
    >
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
  children: ReactNode;
  gap?: Space | undefined;
  isAlert?: boolean | undefined;
  isDivided?: boolean | undefined;
  marker?: ListMarker | undefined;
};

type ListItemProps = {
  children: ReactNode;
};

type DefinitionListProps = {
  children: ReactNode;
  isDivided?: boolean | undefined;
  isGrid?: boolean | undefined;
};

type DefinitionProps = {
  children: ReactNode;
  term: ReactNode;
};
