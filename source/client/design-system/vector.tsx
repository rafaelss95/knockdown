import type { ReactNode } from 'react';
import { contentKey } from '#source/client/keys';
import '#source/client/design-system/vector.css';

export enum VectorMotion {
  STRIKE = 'strike',
  SWING = 'swing',
}

export function Vector(props: VectorProps): ReactNode {
  return (
    <svg aria-hidden="true" className="vector" data-part="vector" viewBox={props.viewBox}>
      {props.layers.map((layer) => (
        <g key={contentKey(layer)}>{movingPaths(layer)}</g>
      ))}
    </svg>
  );
}

function movingPaths(layer: VectorLayer): ReactNode {
  let shown: ReactNode = layer.paths.map((path) => <path d={path} key={path} />);
  for (const motion of layer.motions.toReversed()) {
    shown = <g data-motion={motion}>{shown}</g>;
  }
  return shown;
}

export type VectorLayer = { motions: ReadonlyArray<VectorMotion>; paths: ReadonlyArray<string> };

type VectorProps = { layers: ReadonlyArray<VectorLayer>; viewBox: string };
