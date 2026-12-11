import type { BarMark, BarSegment } from '#source/client/design-system/segment-bar.tsx';
import type { RulerGeometry } from '#source/client/ruler-geometry.ts';
import { SegmentTone } from '#source/client/design-system/segment-bar.tsx';
import { hammerPosition, hammerWidth } from '#source/client/ruler-geometry.ts';

export function rulerSegments(geometry: RulerGeometry): readonly BarSegment[] {
  return [
    { name: 'bid', start: geometry.bid.start, tone: SegmentTone.ACCENT, width: geometry.bid.width },
    {
      name: 'costs',
      start: geometry.costs.start,
      tone: SegmentTone.NEUTRAL,
      width: geometry.costs.width,
    },
    {
      name: 'profit',
      start: geometry.profit.start,
      tone: geometry.isLoss ? SegmentTone.DANGER : SegmentTone.SUCCESS,
      width: geometry.profit.width,
    },
  ];
}

export function hammerMark(geometry: RulerGeometry): BarMark {
  return { isStrong: true, position: hammerPosition(geometry), width: hammerWidth() };
}
