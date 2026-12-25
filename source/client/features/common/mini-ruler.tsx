import type { ReactNode } from 'react';
import type { RuledAnalysis } from '#source/client/ruler-geometry';
import { SegmentBar, SegmentBarSize } from '#source/client/design-system/segment-bar';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { hammerMark, rulerSegments } from '#source/client/features/common/ruler-parts';
import {
  rulerGeometry,
  RULER_HEIGHT_IN_PIXELS,
  RULER_WIDTH_IN_PIXELS,
} from '#source/client/ruler-geometry';
import { screenCopy } from '#source/client/texts/screen-copy';

export function MiniRuler(props: MiniRulerProps): ReactNode {
  const geometry = rulerGeometry(props.analysis);
  return geometry ? (
    <SegmentBar
      height={RULER_HEIGHT_IN_PIXELS}
      marks={[hammerMark(geometry)]}
      segments={rulerSegments(geometry)}
      size={SegmentBarSize.SMALL}
      width={RULER_WIDTH_IN_PIXELS}
    />
  ) : (
    <Paragraph size={TextSize.SMALL} tone={Emphasis.SOFT}>
      {screenCopy.verdict.calculationPending}
    </Paragraph>
  );
}

type MiniRulerProps = { analysis: RuledAnalysis };
