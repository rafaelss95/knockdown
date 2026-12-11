import type { ReactNode } from 'react';

export enum DotTone {
  SUCCESS = 'success',
}

export function Dot(props: DotProps): ReactNode {
  return <span aria-hidden="true" className="dot" data-tone={props.tone} />;
}

type DotProps = {
  tone: DotTone;
};
