import type { ReactNode } from 'react';
import type { LotAnalysis } from '#source/contract/shared';
import { copy } from '#source/client/copy';
import { SegmentBar, SegmentBarSize } from '#source/client/design-system/segment-bar';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { hammerMark, rulerSegments } from '#source/client/features/common/ruler-parts';
import { rulerGeometry, rulerHeight, rulerWidth } from '#source/client/ruler-geometry';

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
    <Paragraph size={TextSize.SMALL} tone={Emphasis.SOFT}>
      {copy.verdict.calculationPending}
    </Paragraph>
  );
}

type MiniRulerProps = { analysis: LotAnalysis };
