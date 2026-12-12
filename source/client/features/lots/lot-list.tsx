import type { ReactNode } from 'react';
import type { DataColumn } from '#source/client/design-system/data-view';
import type { ArchiveNote, OpportunityListItem } from '#source/contract/shared';
import {
  archivedLineText,
  confirmedCountText,
  copy,
  lotNumberText,
  outcomeLabel,
  pipelineColumnLabel,
  selectLotText,
  stageLabel,
  verdictLabel,
} from '#source/client/copy';
import { Badge, BadgeTone } from '#source/client/design-system/badge';
import { IconButton, IconButtonShape } from '#source/client/design-system/button';
import { CellMeter } from '#source/client/design-system/cell-meter';
import {
  ColumnEmphasis,
  ColumnWidth,
  DataView,
  DataViewLook,
  toggled,
} from '#source/client/design-system/data-view';
import { FigureList } from '#source/client/design-system/figure-list';
import { CheckIcon, CloseIcon } from '#source/client/design-system/icon';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { CardGrid, MediaCard, MediaCardFooter } from '#source/client/design-system/media-card';
import { ProblemList } from '#source/client/design-system/problem-list';
import { StretchedLink } from '#source/client/design-system/stretched-link';
import { Thumbnail } from '#source/client/design-system/thumbnail';
import {
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';
import { MiniRuler } from '#source/client/features/common/mini-ruler';
import {
  VerdictBadge,
  verdictIcon,
  verdictTextTone,
} from '#source/client/features/common/verdict-badge';
import { useTriageVote } from '#source/client/features/lots/triage-vote';
import { formatLocalDay, moneyOrDash } from '#source/client/format';
import {
  confirmedFieldCount,
  lotHeadline,
  lotPlace,
  stageLine,
} from '#source/client/lot-facts-text';
import { lotTitle } from '#source/client/lot-summary';
import { lotPath } from '#source/client/paths';
import { stageWaitSummary, verdictReason } from '#source/client/verdict-summary';
import { VoteChoice } from '#source/domain/decision';

export function LotTable(props: LotListProps): ReactNode {
  const { selection } = props;
  return (
    <DataView
      columns={lotColumns(props.onChanged, selection != null)}
      isTableOnly
      look={DataViewLook.FRAMED}
      name="lots"
      rowKey={(item) => item.opportunity.id}
      rows={props.items}
      selection={
        selection == null
          ? undefined
          : {
              allLabel: copy.lot.selectShown,
              chosenKeys: selection.chosenIds,
              onChange: selection.onChange,
              rowLabel: (item) => selectLotText(lotTitle(item.opportunity.lot)),
            }
      }
    />
  );
}

function lotColumns(
  onChanged: () => void,
  isSelecting: boolean,
): readonly DataColumn<OpportunityListItem>[] {
  const columns: DataColumn<OpportunityListItem>[] = [
    {
      label: copy.lot.description,
      value: (item) => <LotIdentity isSelecting={isSelecting} item={item} />,
      width: ColumnWidth.XLARGE,
    },
    {
      label: copy.verdict.column,
      value: (item) => <LotVerdict item={item} />,
      width: ColumnWidth.LARGE,
    },
    {
      emphasis: ColumnEmphasis.SOFT,
      label: copy.lot.notes,
      value: (item) => notesText(item),
      width: ColumnWidth.LARGE,
    },
    {
      emphasis: ColumnEmphasis.STRONG,
      isNumeric: true,
      label: copy.bid.highest,
      value: (item) => moneyOrDash(item.analysis.judgment.maximumBidInCents),
      width: ColumnWidth.MEDIUM,
    },
    {
      isNumeric: true,
      label: copy.auction.minimumColumn,
      value: (item) => moneyOrDash(item.opportunity.lot.priceInCents),
      width: ColumnWidth.MEDIUM,
    },
    {
      label: copy.auction.stageColumn,
      value: (item) => <StageCell item={item} />,
      width: ColumnWidth.SMALL,
    },
    {
      label: copy.verdict.rulerColumn,
      value: (item) => <MiniRuler analysis={item.analysis} />,
      width: ColumnWidth.MEDIUM,
    },
  ];
  if (isSelecting) {
    return columns;
  }
  columns.push({
    isAction: true,
    label: copy.pipeline.triage,
    value: (item) =>
      item.archive == null ? (
        <TriageButtons item={item} onChanged={onChanged} />
      ) : (
        <ArchivedLine archive={item.archive} />
      ),
    width: ColumnWidth.SMALL,
  });
  return columns;
}

function LotIdentity(props: LotIdentityProps): ReactNode {
  const { lot } = props.item.opportunity;
  return (
    <>
      {props.isSelecting ? null : (
        <StretchedLink href={lotPath(props.item.opportunity.id)} label={lotHeadline(lot)} />
      )}
      <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM}>
        <Thumbnail alt={`${copy.photo.caption} ${lotTitle(lot)}`} source={lot.photoLink} />
        <Stack gap={Space.XXSMALL}>
          <Stack align={Alignment.BASELINE} direction={Direction.ROW} gap={Space.SMALL}>
            <Text isSingleLine size={TextSize.TINY} tone={TextTone.SOFT}>
              {lotNumberText(lot.sourceIdentifier)}
            </Text>
            <Text size={TextSize.SMALL} tone={TextTone.DEFAULT} weight={TextWeight.SEMIBOLD}>
              {lotHeadline(lot)}
            </Text>
            {props.item.archive == null ? null : (
              <Badge tone={BadgeTone.NEUTRAL}>{copy.lot.archivedBadge}</Badge>
            )}
          </Stack>
          <Text size={TextSize.SMALL} tone={TextTone.SOFT}>
            {lotPlace(lot)}
          </Text>
          <Confidence item={props.item} />
        </Stack>
      </Stack>
    </>
  );
}

function LotVerdict(props: LotItemViewProps): ReactNode {
  const { analysis } = props.item;
  return (
    <Stack align={Alignment.START} gap={Space.XXSMALL}>
      <Text
        icon={verdictIcon(analysis.judgment.verdict)}
        size={TextSize.BODY}
        tone={verdictTextTone(analysis.judgment.verdict)}
        weight={TextWeight.BOLD}
      >
        {verdictWord(props.item)}
      </Text>
      <Paragraph size={TextSize.SMALL} tone={TextTone.SOFT}>
        {verdictReason(analysis.judgment, false)}
      </Paragraph>
      {analysis.stageWait == null ? null : (
        <Badge isStrong tone={BadgeTone.WARNING}>
          {stageWaitSummary(analysis.stageWait)}
        </Badge>
      )}
    </Stack>
  );
}

function StageCell(props: LotItemViewProps): ReactNode {
  const stage = props.item.analysis.upcomingStage;
  return stage == null ? (
    <Text size={TextSize.SMALL} tone={TextTone.SOFT}>
      {copy.auction.datesPending}
    </Text>
  ) : (
    <Text size={TextSize.SMALL}>{stageLine(stage)}</Text>
  );
}

export function LotCards(props: LotListProps): ReactNode {
  return (
    <CardGrid>
      {props.items.map((item) => (
        <LotCard
          item={item}
          key={item.opportunity.id}
          onChanged={props.onChanged}
          selection={props.selection}
        />
      ))}
    </CardGrid>
  );
}

function LotCard(props: LotCardProps): ReactNode {
  const { analysis, opportunity } = props.item;
  const { lot } = opportunity;
  const { selection } = props;
  return (
    <MediaCard
      chip={analysis.upcomingStage == null ? null : stageLabel(analysis.upcomingStage.stageNumber)}
      href={lotPath(opportunity.id)}
      label={lotHeadline(lot)}
      photo={{
        alt: `${copy.photo.caption} ${lotTitle(lot)}`,
        missingText: copy.photo.missing,
        source: lot.photoLink,
      }}
      selection={
        selection == null
          ? null
          : {
              isChecked: selection.chosenIds.has(opportunity.id),
              label: selectLotText(lotTitle(lot)),
              onChange: (isChecked) =>
                selection.onChange(toggled(selection.chosenIds, opportunity.id, isChecked)),
            }
      }
    >
      <Stack
        align={Alignment.CENTER}
        direction={Direction.ROW}
        gap={Space.MEDIUM}
        justify={Justification.BETWEEN}
      >
        <Text isSingleLine size={TextSize.BODY} tone={TextTone.SOFT}>
          {lotNumberText(lot.sourceIdentifier)}
        </Text>
        <VerdictBadge verdict={analysis.judgment.verdict} />
      </Stack>
      <Paragraph size={TextSize.LARGE} weight={TextWeight.SEMIBOLD}>
        {lotHeadline(lot)}
      </Paragraph>
      <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
        {lotPlace(lot)} ·{' '}
        {confirmedCountText(confirmedFieldCount(analysis), analysis.fields.length)}
      </Paragraph>
      <FigureList
        figures={[
          { label: copy.bid.highest, value: moneyOrDash(analysis.judgment.maximumBidInCents) },
          { label: copy.auction.minimumColumn, value: moneyOrDash(lot.priceInCents) },
        ]}
      />
      {analysis.upcomingStage == null ? null : (
        <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
          {stageLine(analysis.upcomingStage)}
        </Paragraph>
      )}
      <Paragraph size={TextSize.SMALL} tone={TextTone.FAINT}>
        {verdictReason(analysis.judgment, false)}
      </Paragraph>
      {analysis.stageWait == null ? null : (
        <Paragraph size={TextSize.SMALL} tone={TextTone.HIGHLIGHT} weight={TextWeight.SEMIBOLD}>
          {stageWaitSummary(analysis.stageWait)}
        </Paragraph>
      )}
      <MediaCardFooter>
        <Paragraph size={TextSize.SMALL} tone={TextTone.FAINT}>
          {copy.common.notesPrefix} {notesText(props.item)}
        </Paragraph>
        <CardAction item={props.item} onChanged={props.onChanged} selection={selection} />
      </MediaCardFooter>
    </MediaCard>
  );
}

function CardAction(props: LotCardProps): ReactNode {
  if (props.item.archive != null) {
    return <ArchivedMark archive={props.item.archive} />;
  }
  return props.selection == null ? (
    <TriageButtons item={props.item} onChanged={props.onChanged} />
  ) : null;
}

function ArchivedMark(props: ArchivedMarkProps): ReactNode {
  return (
    <Stack align={Alignment.END} gap={Space.XXSMALL}>
      <Badge tone={BadgeTone.NEUTRAL}>{copy.lot.archivedBadge}</Badge>
      <ArchivedLine archive={props.archive} />
    </Stack>
  );
}

function ArchivedLine(props: ArchivedMarkProps): ReactNode {
  return (
    <Text size={TextSize.TINY} tone={TextTone.FAINT}>
      {archivedLineText(formatLocalDay(props.archive.archivedAt), props.archive.archivedByName)}
    </Text>
  );
}

function TriageButtons(props: LotItemProps): ReactNode {
  const triage = useTriageVote(
    () => props.item,
    () => props.onChanged(),
  );
  return (
    <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.SMALL}>
      <IconButton
        icon={CloseIcon}
        isBusy={triage.sending() === VoteChoice.AGAINST}
        isDanger
        isPressed={triage.shownChoice() === VoteChoice.AGAINST}
        label={`${copy.pipeline.triageDiscard} ${lotTitle(props.item.opportunity.lot)}`}
        onClick={() => triage.vote(VoteChoice.AGAINST)}
        shape={IconButtonShape.PILL}
        tooltip={copy.pipeline.triageDiscard}
      />
      <IconButton
        icon={CheckIcon}
        isBusy={triage.sending() === VoteChoice.FOR}
        isPressed={triage.shownChoice() === VoteChoice.FOR}
        label={`${copy.pipeline.triageAnalyze} ${lotTitle(props.item.opportunity.lot)}`}
        onClick={() => triage.vote(VoteChoice.FOR)}
        shape={IconButtonShape.PILL}
        tooltip={copy.pipeline.triageAnalyze}
      />
      <ProblemList problems={triage.problems()} />
    </Stack>
  );
}

function Confidence(props: LotItemViewProps): ReactNode {
  const confirmed = confirmedFieldCount(props.item.analysis);
  return (
    <CellMeter
      cells={props.item.analysis.fields.map((entry) => entry.field)}
      filledCount={confirmed}
      label={confirmedCountText(confirmed, props.item.analysis.fields.length)}
    />
  );
}

function verdictWord(item: OpportunityListItem): string {
  return verdictLabel(item.analysis.judgment.verdict).toLocaleLowerCase('pt-BR');
}

function notesText(item: OpportunityListItem): string {
  return `${outcomeLabel(item.triage.outcome)} · ${pipelineColumnLabel(item.opportunity.pipelineColumn)}`;
}

type ArchivedMarkProps = {
  archive: ArchiveNote;
};
type LotCardProps = LotItemProps & SelectionHolder;

type LotIdentityProps = {
  isSelecting: boolean;
  item: OpportunityListItem;
};

type LotItemProps = {
  item: OpportunityListItem;
  onChanged: () => void;
};

type LotItemViewProps = {
  item: OpportunityListItem;
};

type LotListProps = {
  items: readonly OpportunityListItem[];
  onChanged: () => void;
  selection: LotSelection | null;
};

export type LotSelection = {
  chosenIds: ReadonlySet<string>;
  onChange: (chosenIds: ReadonlySet<string>) => void;
};

type SelectionHolder = {
  selection: LotSelection | null;
};
