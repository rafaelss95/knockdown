import type { ReactNode } from 'react';
import type { LotAnalysis } from '#source/contract/shared.ts';
import { copy } from '#source/client/copy.ts';
import { SegmentBar, SegmentBarSize } from '#source/client/design-system/segment-bar.tsx';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { hammerMark, rulerSegments } from '#source/client/features/common/ruler-parts.ts';
import { rulerGeometry, rulerHeight, rulerWidth } from '#source/client/ruler-geometry.ts';

export function MiniRuler(props: MiniRulerProps): ReactNode {
  const geometry = rulerGeometry(props.analysis);
  return geometry ? (
    <SegmentBar
      height={rulerHeight()}
      marks={[hammerMark(geometry)]}
      segments={rulerSegments(geometry)}
      size={SegmentBarSize.SMALL}
      width={rulerWidth()}
    />
  ) : (
    <Paragraph size={TextSize.SMALL} tone={TextTone.SOFT}>
      {copy.calculationPending}
    </Paragraph>
  );
}

type MiniRulerProps = {
  analysis: LotAnalysis;
};
