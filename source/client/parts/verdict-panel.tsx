import type { JSX } from '@solidjs/web';
import { For, Show } from 'solid-js';
import type { LotAnalysis } from '#source/contract/shared.ts';
import { calculatedAtText, copy, stageLabel, verdictLabel } from '#source/client/copy.ts';
import {
  formatCalendarDate,
  formatMoney,
  formatPercent,
  formatShortDate,
} from '#source/client/format.ts';
import { FigureList } from '#source/client/parts/figure-list.tsx';
import { Icon } from '#source/client/parts/icon.tsx';
import { VerdictBadge, verdictIcon } from '#source/client/parts/verdict-badge.tsx';
import {
  signedPercent,
  stageWaitSummary,
  verdictReason,
  verdictTone,
} from '#source/client/verdict-summary.ts';
import { isWellAboveDistrict } from '#source/domain/district.ts';

export function VerdictPanel(props: VerdictPanelProps): JSX.Element {
  const judgment = (): LotAnalysis['judgment'] => props.analysis.judgment;
  return (
    <section aria-labelledby="verdict-title" class="panel verdict" data-style="framed">
      <div class="verdict-top">
        <p class="verdict-eyebrow">{copy.verdictEyebrow}</p>
        <Show when={props.analysis.upcomingStage}>
          {(stage) => (
            <p class="verdict-basis">
              {calculatedAtText(
                `${stageLabel(stage().stageNumber)}, ${formatShortDate(stage().startsOn)}`,
                formatMoney(judgment().bidInCents),
              )}
            </p>
          )}
        </Show>
      </div>
      <h2 class="visually-hidden" id="verdict-title">
        {copy.verdict}
      </h2>
      <p class="verdict-headline" data-tone={verdictTone(judgment().verdict)}>
        <Icon kind={verdictIcon(judgment().verdict)} />
        {verdictLabel(judgment().verdict).toLocaleLowerCase('pt-BR')}
      </p>
      <p class="verdict-sentence">{verdictReason(judgment())}</p>
      <FigureList
        figures={[
          {
            label: copy.figureReturn,
            value: formatPercent(judgment().returnOnTotalCostInBasisPoints) || '-',
          },
          {
            label: copy.figureTarget,
            value: formatPercent(judgment().targetReturnInBasisPoints) || '-',
          },
          {
            label: copy.figureMaximumBid,
            value: formatMoney(judgment().maximumBidInCents) || '-',
          },
          {
            label: copy.figureTotalCost,
            value: formatMoney(props.analysis.evaluation.result?.totalCostInCents ?? null) || '-',
          },
        ]}
      />
      <Show when={props.analysis.stageWait}>
        {(wait) => <p class="notice">{stageWaitSummary(wait())}</p>}
      </Show>
      <Show when={props.analysis.usesDefaultTarget}>
        <p class="notice">{copy.defaultsNotice}</p>
      </Show>
      <Show when={judgment().maximumBidInCents}>
        {(maximumBidInCents) => (
          <p class="verdict-maximum">
            {copy.verdictMaximumBid}: <strong>{formatMoney(maximumBidInCents())}</strong>
          </p>
        )}
      </Show>
      <Show when={props.analysis.districtComparison}>
        {(comparison) => (
          <>
            <p class="muted">
              {copy.districtAppraisal} {formatMoney(comparison().lotPerSquareMeterInCents)}
              {copy.perSquareMeter} · {copy.districtMedian} ({String(comparison().lotCount)}{' '}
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
        <ul class="stage-verdicts">
          <For each={props.analysis.stageJudgments}>
            {(stage) => (
              <li>
                <span>
                  {formatCalendarDate(stage.startsOn)} · {formatMoney(stage.judgment.bidInCents)}
                </span>
                <VerdictBadge verdict={stage.judgment.verdict} />
              </li>
            )}
          </For>
        </ul>
      </Show>
      <p class="example-note">{copy.verdictNote}</p>
    </section>
  );
}

type VerdictPanelProps = {
  analysis: LotAnalysis;
};
