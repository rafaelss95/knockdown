import type { ReactNode } from 'react';
import type { LotAnalysis } from '#source/contract/shared.ts';
import { calculatedAtText, copy, stageLabel, verdictLabel } from '#source/client/copy.ts';
import { FigureList } from '#source/client/design-system/figure-list.tsx';
import { Icon } from '#source/client/design-system/icon.tsx';
import { VerdictBadge, verdictIcon } from '#source/client/features/common/verdict-badge.tsx';
import {
  formatCalendarDate,
  formatMoney,
  formatPercent,
  formatShortDate,
} from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';
import {
  signedPercent,
  stageWaitSummary,
  verdictReason,
  verdictTone,
} from '#source/client/verdict-summary.ts';
import { isWellAboveNeighborhood } from '#source/domain/neighborhood.ts';

export function VerdictPanel(props: VerdictPanelProps): ReactNode {
  const judgment = (): LotAnalysis['judgment'] => props.analysis.judgment;
  return (
    <section aria-labelledby="verdict-title" className="panel verdict" data-style="framed">
      <div className="verdict-top">
        <p className="verdict-eyebrow">{copy.verdictEyebrow}</p>
        {props.analysis.upcomingStage ? (
          <p className="verdict-basis">
            {calculatedAtText(
              `${stageLabel(props.analysis.upcomingStage.stageNumber)}, ${formatShortDate(props.analysis.upcomingStage.startsOn)}`,
              formatMoney(judgment().bidInCents),
            )}
          </p>
        ) : null}
      </div>
      <h2 className="visually-hidden" id="verdict-title">
        {copy.verdict}
      </h2>
      <p className="verdict-headline" data-tone={verdictTone(judgment().verdict)}>
        <Icon kind={verdictIcon(judgment().verdict)} />
        {verdictLabel(judgment().verdict).toLocaleLowerCase('pt-BR')}
      </p>
      <p className="verdict-sentence">{verdictReason(judgment())}</p>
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
      {props.analysis.stageWait ? (
        <p className="notice">{stageWaitSummary(props.analysis.stageWait)}</p>
      ) : null}
      {props.analysis.usesDefaultTarget ? <p className="notice">{copy.defaultsNotice}</p> : null}
      {((maximumBidInCents) =>
        maximumBidInCents ? (
          <p className="verdict-maximum">
            {copy.verdictMaximumBid}: <strong>{formatMoney(maximumBidInCents)}</strong>
          </p>
        ) : null)(judgment().maximumBidInCents)}
      {props.analysis.neighborhoodComparison ? (
        <>
          <p className="muted">
            {copy.neighborhoodAppraisal}{' '}
            {formatMoney(props.analysis.neighborhoodComparison.lotPerSquareMeterInCents)}
            {copy.perSquareMeter} · {copy.neighborhoodMedian} (
            {String(props.analysis.neighborhoodComparison.lotCount)} {copy.neighborhoodLots}){' '}
            {formatMoney(props.analysis.neighborhoodComparison.medianPerSquareMeterInCents)}
            {copy.perSquareMeter} (
            {signedPercent(props.analysis.neighborhoodComparison.differenceInBasisPoints)})
          </p>
          {isWellAboveNeighborhood(props.analysis.neighborhoodComparison) ? (
            <p className="warning">{copy.neighborhoodAboveWarning}</p>
          ) : null}
        </>
      ) : null}
      {props.analysis.stageJudgments.length > 1 ? (
        <>
          <h3>{copy.verdictStages}</h3>
          <ul className="stage-verdicts">
            {props.analysis.stageJudgments.map((stage) => (
              <li key={contentKey(stage)}>
                <span>
                  {formatCalendarDate(stage.startsOn)} · {formatMoney(stage.judgment.bidInCents)}
                </span>
                <VerdictBadge verdict={stage.judgment.verdict} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <p className="example-note">{copy.verdictNote}</p>
    </section>
  );
}

type VerdictPanelProps = {
  analysis: LotAnalysis;
};
