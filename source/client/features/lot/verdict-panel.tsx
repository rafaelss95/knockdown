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
  moneyOrDash,
} from '#source/client/format';
import { contentKey } from '#source/client/keys';
import { stageLabel, verdictLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { calculatedAtText } from '#source/client/texts/sentences';
import { signedPercent, stageWaitSummary, verdictReason } from '#source/client/verdict-summary';

export function VerdictPanel(props: VerdictPanelProps): ReactNode {
  const { judgment } = props.analysis;
  return (
    <Panel isTitleHidden look={PanelLook.FRAMED} title={screenCopy.verdict.title}>
      <VerdictHead analysis={props.analysis} />
      <Paragraph
        icon={verdictIcon(judgment.verdict)}
        size={TextSize.DISPLAY}
        tone={verdictTextTone(judgment.verdict)}
        weight={TextWeight.BOLD}
      >
        {verdictLabel(judgment.verdict).toLocaleLowerCase('pt-BR')}
      </Paragraph>
      <Paragraph size={TextSize.MEDIUM}>{verdictReason(judgment)}</Paragraph>
      <Divider />
      <VerdictFigures analysis={props.analysis} />
      <VerdictNotices analysis={props.analysis} />
      {props.analysis.neighborhoodComparison ? (
        <NeighborhoodNote
          comparison={props.analysis.neighborhoodComparison}
          isWellAbove={props.analysis.isWellAboveNeighborhood}
        />
      ) : null}
      {props.analysis.stageJudgments.length > 1 ? (
        <StageVerdicts analysis={props.analysis} />
      ) : null}
      <Paragraph size={TextSize.CAPTION} tone={Emphasis.FAINT}>
        {screenCopy.verdict.note}
      </Paragraph>
    </Panel>
  );
}

function VerdictHead({ analysis }: VerdictPanelProps): ReactNode {
  const { judgment, upcomingStage } = analysis;
  return (
    <Stack
      align={Alignment.CENTER}
      direction={Direction.ROW}
      gap={Space.XLARGE}
      justify={Justification.BETWEEN}
    >
      <Text isLabel size={TextSize.TINY} tone={Emphasis.SOFT}>
        {screenCopy.verdict.eyebrow}
      </Text>
      {upcomingStage ? (
        <Text size={TextSize.TINY} tone={Emphasis.SOFT}>
          {calculatedAtText(
            `${stageLabel(upcomingStage.stageNumber)}, ${formatShortDate(upcomingStage.startsOn)}`,
            formatMoney(judgment.bidInCents),
          )}
        </Text>
      ) : null}
    </Stack>
  );
}

function VerdictFigures({ analysis }: VerdictPanelProps): ReactNode {
  const { judgment } = analysis;
  return (
    <FigureList
      figures={[
        {
          label: screenCopy.verdict.figureReturn,
          value: formatPercent(judgment.returnOnTotalCostInBasisPoints) || '-',
        },
        {
          label: screenCopy.verdict.figureTarget,
          value: formatPercent(judgment.targetReturnInBasisPoints) || '-',
        },
        {
          label: screenCopy.verdict.figureMaximumBid,
          value: moneyOrDash(judgment.maximumBidInCents),
        },
        {
          label: screenCopy.verdict.figureTotalCost,
          value: moneyOrDash(analysis.evaluation.result?.totalCostInCents ?? null),
        },
      ]}
    />
  );
}

function VerdictNotices({ analysis }: VerdictPanelProps): ReactNode {
  const { judgment } = analysis;
  return (
    <>
      {analysis.stageWait ? (
        <Callout tone={Tone.WARNING}>{stageWaitSummary(analysis.stageWait)}</Callout>
      ) : null}
      {analysis.usesDefaultTarget ? (
        <Callout tone={Tone.WARNING}>{screenCopy.assumption.defaultsNotice}</Callout>
      ) : null}
      {judgment.maximumBidInCents != null && judgment.maximumBidInCents !== 0 ? (
        <Paragraph size={TextSize.BODY}>
          {screenCopy.verdict.maximumBid}:{' '}
          <Text weight={TextWeight.SEMIBOLD}>{formatMoney(judgment.maximumBidInCents)}</Text>
        </Paragraph>
      ) : null}
    </>
  );
}

function NeighborhoodNote({ comparison, isWellAbove }: NeighborhoodNoteProps): ReactNode {
  return (
    <>
      <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
        {screenCopy.neighborhood.appraisal} {formatMoney(comparison.lotPerSquareMeterInCents)}
        {copy.common.perSquareMeter} · {screenCopy.neighborhood.median} (
        {String(comparison.lotCount)} {screenCopy.neighborhood.lots}){' '}
        {formatMoney(comparison.medianPerSquareMeterInCents)}
        {copy.common.perSquareMeter} ({signedPercent(comparison.differenceInBasisPoints)})
      </Paragraph>
      {isWellAbove ? (
        <Paragraph size={TextSize.BODY} tone={Tone.WARNING}>
          {screenCopy.neighborhood.aboveWarning}
        </Paragraph>
      ) : null}
    </>
  );
}

function StageVerdicts({ analysis }: VerdictPanelProps): ReactNode {
  return (
    <>
      <Subheading>{screenCopy.verdict.stages}</Subheading>
      <List.Root gap={Space.SMALL}>
        {analysis.stageJudgments.map((stage) => (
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
  );
}

type VerdictPanelProps = { analysis: LotAnalysis };

type NeighborhoodNoteProps = { comparison: NeighborhoodComparison; isWellAbove: boolean };

type NeighborhoodComparison = Exclude<LotAnalysis['neighborhoodComparison'], null>;
