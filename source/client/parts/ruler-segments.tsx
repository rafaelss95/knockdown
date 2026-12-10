import type { JSX } from "@solidjs/web";
import type { RulerGeometry } from "#source/client/ruler-geometry.ts";
import { hammerPosition, hammerWidth, rulerHeight } from "#source/client/ruler-geometry.ts";

export function RulerSegments(props: RulerSegmentsProps): JSX.Element {
  return (
    <>
      <rect
        class="segment-bid"
        data-part="segment-bid"
        height={rulerHeight()}
        width={props.geometry.bid.width}
        x={props.geometry.bid.start}
        y="0"
      />
      <rect
        class="segment-cost"
        data-part="segment-cost"
        height={rulerHeight()}
        width={props.geometry.costs.width}
        x={props.geometry.costs.start}
        y="0"
      />
      <rect
        class={props.geometry.isLoss ? "segment-loss" : "segment-profit"}
        data-part="segment-profit"
        height={rulerHeight()}
        width={props.geometry.profit.width}
        x={props.geometry.profit.start}
        y="0"
      />
      <rect
        class="hammer-mark"
        data-part="hammer-mark"
        height={rulerHeight()}
        width={hammerWidth()}
        x={hammerPosition(props.geometry)}
        y="0"
      />
    </>
  );
}

type RulerSegmentsProps = {
  geometry: RulerGeometry;
};
