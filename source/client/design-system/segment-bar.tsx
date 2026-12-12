import type { ReactNode } from 'react';
import '#source/client/design-system/segment-bar.css';

export enum SegmentBarSize {
  LARGE = 'large',
  SMALL = 'small',
}

export enum SegmentTone {
  ACCENT = 'accent',
  DANGER = 'danger',
  NEUTRAL = 'neutral',
  SUCCESS = 'success',
}

export function SegmentBar(props: SegmentBarProps): ReactNode {
  return (
    <svg
      aria-hidden="true"
      className="segment-bar"
      data-size={props.size}
      preserveAspectRatio="none"
      viewBox={`0 0 ${String(props.width)} ${String(props.height)}`}
    >
      {props.segments.map((segment) => (
        <rect
          className="segment-bar-part"
          data-tone={segment.tone}
          height={props.height}
          key={segment.name}
          width={segment.width}
          x={segment.start}
          y="0"
        />
      ))}
      {props.marks.map((mark) => (
        <rect
          className="segment-bar-mark"
          data-weight={mark.isStrong ? 'strong' : undefined}
          height={props.height}
          key={`${mark.isStrong ? 'strong' : 'thin'}-${String(mark.position)}`}
          width={mark.width}
          x={mark.position}
          y="0"
        />
      ))}
    </svg>
  );
}

export type BarSegment = {
  readonly name: string;
  readonly start: number;
  readonly tone: SegmentTone;
  readonly width: number;
};

export type BarMark = {
  readonly isStrong: boolean;
  readonly position: number;
  readonly width: number;
};

type SegmentBarProps = {
  readonly height: number;
  readonly marks: readonly BarMark[];
  readonly segments: readonly BarSegment[];
  readonly size: SegmentBarSize;
  readonly width: number;
};
