import type { ReactNode } from 'react';

export enum FillLevel {
  EMPTY = 'empty',
  FULL = 'full',
  HALF = 'half',
}

export function FillMark(props: FillMarkProps): ReactNode {
  return <span aria-hidden="true" className="fill-mark" data-level={props.level} />;
}

type FillMarkProps = {
  level: FillLevel;
};
