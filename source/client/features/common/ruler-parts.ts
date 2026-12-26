import type { BarMark, BarSegment } from '#source/client/design-system/segment-bar';
import type { RulerGeometry } from '#source/client/ruler-geometry';
import { Tone } from '#source/client/design-system/tone';
import { HAMMER_WIDTH_IN_PIXELS, hammerPosition } from '#source/client/ruler-geometry';

export function rulerSegments(geometry: RulerGeometry): ReadonlyArray<BarSegment> {
  return [
    { name: 'bid', start: geometry.bid.start, tone: Tone.ACCENT, width: geometry.bid.width },
    { name: 'costs', start: geometry.costs.start, tone: Tone.NEUTRAL, width: geometry.costs.width },
    {
      name: 'profit',
      start: geometry.profit.start,
      tone: geometry.isLoss ? Tone.DANGER : Tone.SUCCESS,
      width: geometry.profit.width,
    },
  ];
}

export function hammerMark(geometry: RulerGeometry): BarMark {
  return { isStrong: true, position: hammerPosition(geometry), width: HAMMER_WIDTH_IN_PIXELS };
}
