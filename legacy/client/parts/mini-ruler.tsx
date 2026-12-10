import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import type { LotAnalysis } from "#source/contract/shared.ts";
import { copy } from "#source/client/copy.ts";
import { RulerSegments } from "#source/client/parts/ruler-segments.tsx";
import { rulerGeometry, rulerHeight, rulerWidth } from "#source/client/ruler-geometry.ts";

export function MiniRuler(props: MiniRulerProps): JSX.Element {
  return (
    <Show
      fallback={<p class="muted">{copy.calculationPending}</p>}
      when={rulerGeometry(props.analysis)}
    >
      {(geometry) => (
        <svg
          aria-hidden="true"
          class="ruler ruler-small"
          preserveAspectRatio="none"
          viewBox={`0 0 ${String(rulerWidth())} ${String(rulerHeight())}`}
        >
          <RulerSegments geometry={geometry()} />
        </svg>
      )}
    </Show>
  );
}

type MiniRulerProps = {
  analysis: LotAnalysis;
};
