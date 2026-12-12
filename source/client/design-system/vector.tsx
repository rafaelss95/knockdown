import type { ReactNode } from 'react';
import { contentKey } from '#source/client/keys';
import '#source/client/design-system/vector.css';

export enum VectorMotion {
  STRIKE = 'strike',
  SWING = 'swing',
}

export function Vector(props: VectorProps): ReactNode {
  return (
    <svg aria-hidden="true" className="vector" viewBox={props.viewBox}>
      {props.layers.map((layer) => (
        <g key={contentKey(layer)}>{movingPaths(layer)}</g>
      ))}
    </svg>
  );
}

function movingPaths(layer: VectorLayer): ReactNode {
  const paths = layer.paths.map((path) => <path d={path} key={path} />);
  return layer.motions.reduceRight<ReactNode>(
    (accumulator, motion) => <g data-motion={motion}>{accumulator}</g>,
    paths,
  );
}

export type VectorLayer = {
  readonly motions: readonly VectorMotion[];
  readonly paths: readonly string[];
};

type VectorProps = { readonly layers: readonly VectorLayer[]; readonly viewBox: string };
