import type { ReactNode } from 'react';
import type { LotAnalysis } from '#source/contract/shared';
import { copy } from '#source/client/copy';
import { Callout } from '#source/client/design-system/callout';
import { Divider } from '#source/client/design-system/divider';
import { FigureList } from '#source/client/design-system/figure-list';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { List } from '#source/client/design-system/list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import {
  Paragraph,
  Subheading,
  Text,
  TextSize,
  TextWeight,
} from '#source/client/design-system/typography';
import {
  VerdictBadge,
  verdictIcon,
  verdictTextTone,
} from '#source/client/features/common/verdict-badge';
import {
  formatCalendarDate,
  formatMoney,
  formatPercent,
  formatShortDate,
} from '#source/client/format';
import { contentKey } from '#source/client/keys';
import { stageLabel, verdictLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { calculatedAtText } from '#source/client/texts/sentences';
import { signedPercent, stageWaitSummary, verdictReason } from '#source/client/verdict-summary';

export function VerdictPanel(props: VerdictPanelProps): ReactNode {
  const judgment = (): LotAnalysis['judgment'] => props.analysis.judgment;
  return (
    <Panel isTitleHidden look={PanelLook.FRAMED} title={screenCopy.verdict.title}>
      <Stack
        align={Alignment.CENTER}
        direction={Direction.ROW}
        gap={Space.XLARGE}
        justify={Justification.BETWEEN}
      >
        <Text isLabel size={TextSize.TINY} tone={Emphasis.SOFT}>
          {screenCopy.verdict.eyebrow}
        </Text>
        {props.analysis.upcomingStage ? (
          <Text size={TextSize.TINY} tone={Emphasis.SOFT}>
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
      <Divider />
      <FigureList
        figures={[
          {
            label: screenCopy.verdict.figureReturn,
            value: formatPercent(judgment().returnOnTotalCostInBasisPoints) || '-',
          },
          {
            label: screenCopy.verdict.figureTarget,
            value: formatPercent(judgment().targetReturnInBasisPoints) || '-',
          },
          {
            label: screenCopy.verdict.figureMaximumBid,
            value: formatMoney(judgment().maximumBidInCents) || '-',
          },
          {
            label: screenCopy.verdict.figureTotalCost,
            value: formatMoney(props.analysis.evaluation.result?.totalCostInCents ?? null) || '-',
          },
        ]}
      />
      {props.analysis.stageWait ? (
        <Callout tone={Tone.WARNING}>{stageWaitSummary(props.analysis.stageWait)}</Callout>
      ) : null}
      {props.analysis.usesDefaultTarget ? (
        <Callout tone={Tone.WARNING}>{screenCopy.assumption.defaultsNotice}</Callout>
      ) : null}
      {((maximumBidInCents) =>
        maximumBidInCents != null && maximumBidInCents !== 0 ? (
          <Paragraph size={TextSize.BODY}>
            {screenCopy.verdict.maximumBid}:{' '}
            <Text weight={TextWeight.SEMIBOLD}>{formatMoney(maximumBidInCents)}</Text>
          </Paragraph>
        ) : null)(judgment().maximumBidInCents)}
      {props.analysis.neighborhoodComparison ? (
        <>
          <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
            {screenCopy.neighborhood.appraisal}{' '}
            {formatMoney(props.analysis.neighborhoodComparison.lotPerSquareMeterInCents)}
            {copy.common.perSquareMeter} · {screenCopy.neighborhood.median} (
            {String(props.analysis.neighborhoodComparison.lotCount)} {screenCopy.neighborhood.lots}){' '}
            {formatMoney(props.analysis.neighborhoodComparison.medianPerSquareMeterInCents)}
            {copy.common.perSquareMeter} (
            {signedPercent(props.analysis.neighborhoodComparison.differenceInBasisPoints)})
          </Paragraph>
          {props.analysis.isWellAboveNeighborhood ? (
            <Paragraph size={TextSize.BODY} tone={Tone.WARNING}>
              {screenCopy.neighborhood.aboveWarning}
            </Paragraph>
          ) : null}
        </>
      ) : null}
      {props.analysis.stageJudgments.length > 1 ? (
        <>
          <Subheading>{screenCopy.verdict.stages}</Subheading>
          <List.Root gap={Space.SMALL}>
            {props.analysis.stageJudgments.map((stage) => (
              <List.Item key={contentKey(stage)}>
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
              </List.Item>
            ))}
          </List.Root>
        </>
      ) : null}
      <Paragraph size={TextSize.CAPTION} tone={Emphasis.FAINT}>
        {screenCopy.verdict.note}
      </Paragraph>
    </Panel>
  );
}

type VerdictPanelProps = { analysis: LotAnalysis };
