import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import type { Digest } from "#source/contract/shared.ts";
import { copy, laterStageText, momentText, stageLabel, verdictLabel } from "#source/client/copy.ts";
import { formatCalendarDate, formatMoney, formatPercent } from "#source/client/format.ts";
import { lotPath } from "#source/client/paths.ts";
import { verdictTone } from "#source/client/verdict-summary.ts";

const LISTED_LOT_COUNT = 5;

export function DigestPanel(props: DigestPanelProps): JSX.Element {
  return (
    <section aria-labelledby="digest-title" class="panel">
      <h2 id="digest-title">{copy.digestTitle}</h2>
      <p>
        <strong>{String(props.digest.worthwhile.length)}</strong> {copy.digestWorthwhile} ·{" "}
        {String(props.digest.belowTargetCount)} {copy.digestBelowTarget}
      </p>
      <Show when={props.digest.worthwhile.length > 0}>
        <ul class="stack">
          <For each={props.digest.worthwhile.slice(0, LISTED_LOT_COUNT)}>
            {(lot) => (
              <li>
                <a href={lotPath(lot.opportunityId)}>{lot.address}</a>{" "}
                <span class="muted">
                  {copy.verdictReturn} {formatPercent(lot.returnOnTotalCostInBasisPoints)} ·{" "}
                  {copy.verdictMaximumBid} {formatMoney(lot.maximumBidInCents)}
                  <Show when={lot.laterStageNumber}>
                    {(stageNumber) => <> · {laterStageText(stageLabel(stageNumber()))}</>}
                  </Show>
                </span>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <Show when={props.digest.auctions.length > 0}>
        <h3>{copy.digestAuctions}</h3>
        <ul class="stack">
          <For each={props.digest.auctions}>
            {(auction) => (
              <li>
                {momentText(formatCalendarDate(auction.startsOn), auction.startsAt)} ·{" "}
                <a href={lotPath(auction.opportunityId)}>{auction.address}</a> ·{" "}
                {formatMoney(auction.bidInCents)}{" "}
                <span class="badge" data-tone={verdictTone(auction.verdict)}>
                  {verdictLabel(auction.verdict)}
                </span>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </section>
  );
}

type DigestPanelProps = {
  digest: Digest;
};
