import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import type { LotAnalysis } from "#source/contract/shared.ts";
import { copy, verdictLabel } from "#source/client/copy.ts";
import { formatMoney } from "#source/client/format.ts";
import { verdictReason, verdictTone } from "#source/client/verdict-summary.ts";

export function VerdictPanel(props: VerdictPanelProps): JSX.Element {
  const judgment = (): LotAnalysis["judgment"] => props.analysis.judgment;
  return (
    <section aria-labelledby="verdict-title" class="panel verdict">
      <h2 id="verdict-title">{copy.verdict}</h2>
      <p class="verdict-label" data-tone={verdictTone(judgment().verdict)}>
        {verdictLabel(judgment().verdict)}
      </p>
      <p>{verdictReason(judgment())}</p>
      <Show when={judgment().maximumBidInCents}>
        {(maximumBidInCents) => (
          <p>
            {copy.verdictMaximumBid}: <strong>{formatMoney(maximumBidInCents())}</strong>
          </p>
        )}
      </Show>
      <p class="label">{copy.verdictNote}</p>
    </section>
  );
}

type VerdictPanelProps = {
  analysis: LotAnalysis;
};
