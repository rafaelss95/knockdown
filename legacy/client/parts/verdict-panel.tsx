import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import type { LotAnalysis } from "#source/contract/shared.ts";
import { copy, verdictLabel } from "#source/client/copy.ts";
import { formatCalendarDate, formatMoney } from "#source/client/format.ts";
import {
  signedPercent,
  stageWaitSummary,
  verdictReason,
  verdictTone,
} from "#source/client/verdict-summary.ts";
import { isWellAboveDistrict } from "#source/domain/district.ts";

export function VerdictPanel(props: VerdictPanelProps): JSX.Element {
  const judgment = (): LotAnalysis["judgment"] => props.analysis.judgment;
  return (
    <section aria-labelledby="verdict-title" class="panel verdict">
      <h2 id="verdict-title">{copy.verdict}</h2>
      <p class="verdict-label" data-tone={verdictTone(judgment().verdict)}>
        {verdictLabel(judgment().verdict)}
      </p>
      <p>{verdictReason(judgment())}</p>
      <Show when={props.analysis.stageWait}>
        {(wait) => <p class="stage-wait">{stageWaitSummary(wait())}</p>}
      </Show>
      <Show when={props.analysis.usesDefaultTarget}>
        <p class="muted">{copy.defaultsNotice}</p>
      </Show>
      <Show when={judgment().maximumBidInCents}>
        {(maximumBidInCents) => (
          <p>
            {copy.verdictMaximumBid}: <strong>{formatMoney(maximumBidInCents())}</strong>
          </p>
        )}
      </Show>
      <Show when={props.analysis.districtComparison}>
        {(comparison) => (
          <>
            <p class="muted">
              {copy.districtAppraisal} {formatMoney(comparison().lotPerSquareMeterInCents)}
              {copy.perSquareMeter} · {copy.districtMedian} ({String(comparison().lotCount)}{" "}
              {copy.districtLots}) {formatMoney(comparison().medianPerSquareMeterInCents)}
              {copy.perSquareMeter} ({signedPercent(comparison().differenceInBasisPoints)})
            </p>
            <Show when={isWellAboveDistrict(comparison())}>
              <p class="warning">{copy.districtAboveWarning}</p>
            </Show>
          </>
        )}
      </Show>
      <Show when={props.analysis.stageJudgments.length > 1}>
        <h3>{copy.verdictStages}</h3>
        <ul class="stack">
          <For each={props.analysis.stageJudgments}>
            {(stage) => (
              <li>
                {formatCalendarDate(stage.startsOn)} · {formatMoney(stage.judgment.bidInCents)} ·{" "}
                <span class="badge" data-tone={verdictTone(stage.judgment.verdict)}>
                  {verdictLabel(stage.judgment.verdict)}
                </span>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <p class="label">{copy.verdictNote}</p>
    </section>
  );
}

type VerdictPanelProps = {
  analysis: LotAnalysis;
};
