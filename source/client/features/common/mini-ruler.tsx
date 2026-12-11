import type { ReactNode } from 'react';
import type { LotAnalysis } from '#source/contract/shared.ts';
import { copy } from '#source/client/copy.ts';
import { RulerSegments } from '#source/client/features/common/ruler-segments.tsx';
import { rulerGeometry, rulerHeight, rulerWidth } from '#source/client/ruler-geometry.ts';

export function MiniRuler(props: MiniRulerProps): ReactNode {
  const geometry = rulerGeometry(props.analysis);
  return geometry ? (
    <svg
      aria-hidden="true"
      className="ruler ruler-small"
      preserveAspectRatio="none"
      viewBox={`0 0 ${String(rulerWidth())} ${String(rulerHeight())}`}
    >
      <RulerSegments geometry={geometry} />
    </svg>
  ) : (
    <p className="muted">{copy.calculationPending}</p>
  );
}

type MiniRulerProps = {
  analysis: LotAnalysis;
};
