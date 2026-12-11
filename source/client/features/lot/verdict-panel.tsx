import type { ReactNode } from 'react';
import { useId } from 'react';
import type { LotAnalysis } from '#source/contract/shared.ts';
import { calculatedAtText, copy, stageLabel, verdictLabel } from '#source/client/copy.ts';
import { Callout, CalloutTone } from '#source/client/design-system/callout.tsx';
import { FigureList } from '#source/client/design-system/figure-list.tsx';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout.tsx';
import { List, ListItem } from '#source/client/design-system/list.tsx';
import { Separator } from '#source/client/design-system/separator.tsx';
import { Surface } from '#source/client/design-system/surface.tsx';
import {
  Heading,
  HeadingLevel,
  Paragraph,
  Subheading,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography.tsx';
import {
  VerdictBadge,
  verdictIcon,
  verdictTextTone,
} from '#source/client/features/common/verdict-badge.tsx';
import {
  formatCalendarDate,
  formatMoney,
  formatPercent,
  formatShortDate,
} from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';
import { signedPercent, stageWaitSummary, verdictReason } from '#source/client/verdict-summary.ts';
import { isWellAboveNeighborhood } from '#source/domain/neighborhood.ts';

export function VerdictPanel(props: VerdictPanelProps): ReactNode {
  const judgment = (): LotAnalysis['judgment'] => props.analysis.judgment;
  const titleId = useId();
  return (
    <Surface isFramed labelledBy={titleId}>
      <Heading id={titleId} isReaderOnly level={HeadingLevel.TWO}>
        {copy.verdict}
      </Heading>
      <Stack
        align={Alignment.CENTER}
        direction={Direction.ROW}
        gap={Space.XLARGE}
        justify={Justification.BETWEEN}
      >
        <Text isLabel size={TextSize.TINY} tone={TextTone.SOFT}>
          {copy.verdictEyebrow}
        </Text>
        {props.analysis.upcomingStage ? (
          <Text size={TextSize.TINY} tone={TextTone.SOFT}>
            {calculatedAtText(
              `${stageLabel(props.analysis.upcomingStage.stageNumber)}, ${formatShortDate(props.analysis.upcomingStage.startsOn)}`,
              formatMoney(judgment().bidInCents),
            )}
          </Text>
        ) : null}
      </Stack>
      <Paragraph
        icon={verdictIcon(judgment().verdict)}
        size={TextSize.DISPLAY}
        tone={verdictTextTone(judgment().verdict)}
        weight={TextWeight.BOLD}
      >
        {verdictLabel(judgment().verdict).toLocaleLowerCase('pt-BR')}
      </Paragraph>
      <Paragraph size={TextSize.MEDIUM}>{verdictReason(judgment())}</Paragraph>
      <Separator />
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
        <Callout tone={CalloutTone.WARNING}>{stageWaitSummary(props.analysis.stageWait)}</Callout>
      ) : null}
      {props.analysis.usesDefaultTarget ? (
        <Callout tone={CalloutTone.WARNING}>{copy.defaultsNotice}</Callout>
      ) : null}
      {((maximumBidInCents) =>
        maximumBidInCents ? (
          <Paragraph size={TextSize.BODY}>
            {copy.verdictMaximumBid}:{' '}
            <Text weight={TextWeight.SEMIBOLD}>{formatMoney(maximumBidInCents)}</Text>
          </Paragraph>
        ) : null)(judgment().maximumBidInCents)}
      {props.analysis.neighborhoodComparison ? (
        <>
          <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
            {copy.neighborhoodAppraisal}{' '}
            {formatMoney(props.analysis.neighborhoodComparison.lotPerSquareMeterInCents)}
            {copy.perSquareMeter} · {copy.neighborhoodMedian} (
            {String(props.analysis.neighborhoodComparison.lotCount)} {copy.neighborhoodLots}){' '}
            {formatMoney(props.analysis.neighborhoodComparison.medianPerSquareMeterInCents)}
            {copy.perSquareMeter} (
            {signedPercent(props.analysis.neighborhoodComparison.differenceInBasisPoints)})
          </Paragraph>
          {isWellAboveNeighborhood(props.analysis.neighborhoodComparison) ? (
            <Paragraph size={TextSize.BODY} tone={TextTone.HIGHLIGHT}>
              {copy.neighborhoodAboveWarning}
            </Paragraph>
          ) : null}
        </>
      ) : null}
      {props.analysis.stageJudgments.length > 1 ? (
        <>
          <Subheading>{copy.verdictStages}</Subheading>
          <List gap={Space.SMALL}>
            {props.analysis.stageJudgments.map((stage) => (
              <ListItem key={contentKey(stage)}>
                <Stack
                  align={Alignment.CENTER}
                  direction={Direction.ROW}
                  gap={Space.MEDIUM}
                  justify={Justification.BETWEEN}
                >
                  <Text size={TextSize.BODY}>
                    {formatCalendarDate(stage.startsOn)} · {formatMoney(stage.judgment.bidInCents)}
                  </Text>
                  <VerdictBadge verdict={stage.judgment.verdict} />
                </Stack>
              </ListItem>
            ))}
          </List>
        </>
      ) : null}
      <Paragraph size={TextSize.CAPTION} tone={TextTone.FAINT}>
        {copy.verdictNote}
      </Paragraph>
    </Surface>
  );
}

type VerdictPanelProps = {
  analysis: LotAnalysis;
};
