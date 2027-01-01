import type { ReactNode } from 'react';
import { memo, useMemo } from 'react';
import type { DataColumn } from '#source/client/design-system/data-view';
import type { LotActionHandler } from '#source/client/features/lots/lot-actions';
import type { ArchiveNote, ListedLot } from '#source/contract/shared';
import { copy } from '#source/client/copy';
import { Badge } from '#source/client/design-system/badge';
import { CellMeter } from '#source/client/design-system/cell-meter';
import {
  ColumnEmphasis,
  ColumnWidth,
  DataView,
  DataViewLook,
  toggled,
} from '#source/client/design-system/data-view';
import { FigureList } from '#source/client/design-system/figure-list';
import { useLatestCallback } from '#source/client/design-system/latest-callback';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { CardGrid, MediaCard } from '#source/client/design-system/media-card';
import { StretchedLink } from '#source/client/design-system/stretched-link';
import { Thumbnail } from '#source/client/design-system/thumbnail';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize, TextWeight } from '#source/client/design-system/typography';
import { HammerMark } from '#source/client/features/common/brand-mark';
import { LotCardHead } from '#source/client/features/common/lot-card-head';
import { MiniRuler } from '#source/client/features/common/mini-ruler';
import {
  VerdictBadge,
  verdictIcon,
  verdictTextTone,
} from '#source/client/features/common/verdict-badge';
import { LotMenu } from '#source/client/features/lots/lot-actions';
import { formatLocalDay, moneyOrDash } from '#source/client/format';
import { lotHeadline, lotPlace, stageLine } from '#source/client/lot-facts-text';
import { lotTitle } from '#source/client/lot-summary';
import { lotPath } from '#source/client/paths';
import {
  outcomeLabel,
  funnelColumnLabel,
  stageLabel,
  verdictLabel,
} from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { selectLotText } from '#source/client/texts/selection-texts';
import {
  archivedLineText,
  confirmedCountText,
  lotNumberText,
} from '#source/client/texts/sentences';
import { stageWaitSummary, verdictReason } from '#source/client/verdict-summary';
import { LotField } from '#source/domain/lot';

const lotFields = Object.values(LotField);
const LotCard = memo(LotCardContent);
const lotFactColumns = [
  {
    label: screenCopy.verdict.column,
    value: (item): ReactNode => <LotVerdict item={item} />,
    width: ColumnWidth.LARGE,
  },
  {
    emphasis: ColumnEmphasis.SOFT,
    label: copy.lot.notes,
    value: (item): ReactNode => notesText(item),
    width: ColumnWidth.LARGE,
  },
  {
    emphasis: ColumnEmphasis.STRONG,
    isNumeric: true,
    label: copy.bid.highest,
    value: (item): ReactNode => moneyOrDash(item.analysis.judgment.maximumBidInCents),
    width: ColumnWidth.MEDIUM,
  },
  {
    isNumeric: true,
    label: screenCopy.auction.minimumBid,
    value: (item): ReactNode => moneyOrDash(item.opportunity.lot.priceInCents),
    width: ColumnWidth.MEDIUM,
  },
  {
    label: screenCopy.auction.stage,
    value: (item): ReactNode => <StageCell item={item} />,
    width: ColumnWidth.SMALL,
  },
  {
    label: screenCopy.verdict.rulerColumn,
    value: (item): ReactNode => <MiniRuler analysis={item.analysis} />,
    width: ColumnWidth.MEDIUM,
  },
] as const satisfies ReadonlyArray<DataColumn<ListedLot>>;

export function LotTable(props: LotListProps): ReactNode {
  const { onAction, selection } = props;
  const isSelecting = selection != null;
  const columns = useMemo(() => lotColumns(onAction, isSelecting), [isSelecting, onAction]);
  return (
    <DataView
      columns={columns}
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
  onAction: LotActionHandler,
  isSelecting: boolean,
): ReadonlyArray<DataColumn<ListedLot>> {
  const columns = [identityColumn(isSelecting), ...lotFactColumns];
  return isSelecting ? columns : [...columns, actionColumn(onAction)];
}

function LotIdentity(props: LotIdentityProps): ReactNode {
  const { lot } = props.item.opportunity;
  return (
    <>
      {props.isSelecting ? null : (
        <StretchedLink href={lotPath(props.item.opportunity.id)} label={lotHeadline(lot)} />
      )}
      <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM}>
        <Thumbnail
          alt={`${screenCopy.photo.caption} ${lotTitle(lot)}`}
          source={lot.photoLink}
          waitMark={<HammerMark />}
        />
        <Stack gap={Space.XXSMALL}>
          <Stack align={Alignment.BASELINE} direction={Direction.ROW} gap={Space.SMALL}>
            <Text isSingleLine size={TextSize.TINY} tone={Emphasis.SOFT}>
              {lotNumberText(lot.sourceIdentifier)}
            </Text>
            <Text size={TextSize.SMALL} tone={Emphasis.DEFAULT} weight={TextWeight.SEMIBOLD}>
              {lotHeadline(lot)}
            </Text>
            {props.item.archive == null ? null : (
              <Badge tone={Tone.NEUTRAL}>{copy.lot.archivedBadge}</Badge>
            )}
          </Stack>
          <Text size={TextSize.SMALL} tone={Emphasis.SOFT}>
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
      <Paragraph size={TextSize.SMALL} tone={Emphasis.SOFT}>
        {verdictReason(analysis.judgment, false)}
      </Paragraph>
      {analysis.stageWait == null ? null : (
        <Badge isMultiline isStrong tone={Tone.WARNING}>
          {stageWaitSummary(analysis.stageWait)}
        </Badge>
      )}
    </Stack>
  );
}

function StageCell(props: LotItemViewProps): ReactNode {
  const stage = props.item.analysis.upcomingStage;
  return stage == null ? (
    <Text size={TextSize.SMALL} tone={Emphasis.SOFT}>
      {screenCopy.auction.datesPending}
    </Text>
  ) : (
    <Text size={TextSize.SMALL}>{stageLine(stage)}</Text>
  );
}

export function LotCards(props: LotListProps): ReactNode {
  const { selection } = props;
  const chooseLot = useLatestCallback((opportunityId: string, isChosen: boolean): void => {
    selection?.onChange(toggled(selection.chosenIds, opportunityId, isChosen));
  });
  return (
    <CardGrid>
      {props.items.map((item) => (
        <LotCard
          isChecked={selection?.chosenIds.has(item.opportunity.id) === true}
          isSelecting={selection != null}
          item={item}
          key={item.opportunity.id}
          onAction={props.onAction}
          onChoose={chooseLot}
        />
      ))}
    </CardGrid>
  );
}

function LotCardContent(props: LotCardProps): ReactNode {
  const { analysis, opportunity } = props.item;
  const { lot } = opportunity;
  return (
    <MediaCard
      chip={analysis.upcomingStage == null ? null : stageLabel(analysis.upcomingStage.stageNumber)}
      footer={
        <>
          <Paragraph size={TextSize.SMALL} tone={Emphasis.FAINT}>
            {copy.common.notesPrefix} {notesText(props.item)}
          </Paragraph>
          <CardAction isSelecting={props.isSelecting} item={props.item} onAction={props.onAction} />
        </>
      }
      href={lotPath(opportunity.id)}
      label={lotHeadline(lot)}
      photo={{
        alt: `${screenCopy.photo.caption} ${lotTitle(lot)}`,
        missingText: screenCopy.photo.missing,
        source: lot.photoLink,
        waitMark: <HammerMark />,
      }}
      selection={
        props.isSelecting
          ? {
              isChecked: props.isChecked,
              label: selectLotText(lotTitle(lot)),
              onChange: (isChecked): void => {
                props.onChoose(opportunity.id, isChecked);
              },
            }
          : null
      }
    >
      <LotCardHead
        badge={<VerdictBadge verdict={analysis.judgment.verdict} />}
        sourceIdentifier={lot.sourceIdentifier}
      />
      <CardFacts item={props.item} />
    </MediaCard>
  );
}

function CardAction(props: CardActionProps): ReactNode {
  if (props.isSelecting) {
    return props.item.archive == null ? null : <ArchivedMark archive={props.item.archive} />;
  }
  return (
    <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.SMALL}>
      {props.item.archive == null ? null : <ArchivedMark archive={props.item.archive} />}
      <LotMenu item={props.item} onAction={props.onAction} />
    </Stack>
  );
}

function ArchivedMark(props: ArchivedMarkProps): ReactNode {
  return (
    <Stack align={Alignment.END} gap={Space.XXSMALL}>
      <Badge tone={Tone.NEUTRAL}>{copy.lot.archivedBadge}</Badge>
      <ArchivedLine archive={props.archive} />
    </Stack>
  );
}

function ArchivedLine(props: ArchivedMarkProps): ReactNode {
  return (
    <Text size={TextSize.TINY} tone={Emphasis.FAINT}>
      {archivedLineText(formatLocalDay(props.archive.archivedAt), props.archive.archivedByName)}
    </Text>
  );
}

function Confidence(props: LotItemViewProps): ReactNode {
  const { confirmedFieldCount } = props.item;
  return (
    <CellMeter
      cells={lotFields}
      filledCount={confirmedFieldCount}
      label={confirmedCountText(confirmedFieldCount, lotFields.length)}
    />
  );
}

function verdictWord(item: ListedLot): string {
  return verdictLabel(item.analysis.judgment.verdict).toLocaleLowerCase('pt-BR');
}

function notesText(item: ListedLot): string {
  return `${outcomeLabel(item.triage.outcome)} · ${funnelColumnLabel(item.opportunity.funnelColumn)}`;
}

function identityColumn(isSelecting: boolean): DataColumn<ListedLot> {
  return {
    label: copy.lot.description,
    value: (item) => <LotIdentity isSelecting={isSelecting} item={item} />,
    width: ColumnWidth.XLARGE,
  };
}

function actionColumn(onAction: LotActionHandler): DataColumn<ListedLot> {
  return {
    isAction: true,
    label: copy.lot.actions,
    value: (item) => (
      <Stack
        align={Alignment.CENTER}
        direction={Direction.ROW}
        gap={Space.SMALL}
        justify={Justification.END}
      >
        {item.archive == null ? null : <ArchivedLine archive={item.archive} />}
        <LotMenu item={item} onAction={onAction} />
      </Stack>
    ),
    width: ColumnWidth.SMALL,
  };
}

function CardFacts({ item }: LotItemViewProps): ReactNode {
  const { analysis, opportunity } = item;
  const { lot } = opportunity;
  return (
    <>
      <Paragraph size={TextSize.LARGE} weight={TextWeight.SEMIBOLD}>
        {lotHeadline(lot)}
      </Paragraph>
      <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
        {lotPlace(lot)} · {confirmedCountText(item.confirmedFieldCount, lotFields.length)}
      </Paragraph>
      <FigureList
        figures={[
          { label: copy.bid.highest, value: moneyOrDash(analysis.judgment.maximumBidInCents) },
          { label: screenCopy.auction.minimumBid, value: moneyOrDash(lot.priceInCents) },
        ]}
      />
      {analysis.upcomingStage == null ? null : (
        <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
          {stageLine(analysis.upcomingStage)}
        </Paragraph>
      )}
      <Paragraph size={TextSize.SMALL} tone={Emphasis.FAINT}>
        {verdictReason(analysis.judgment, false)}
      </Paragraph>
      {analysis.stageWait == null ? null : (
        <Paragraph size={TextSize.SMALL} tone={Tone.WARNING} weight={TextWeight.SEMIBOLD}>
          {stageWaitSummary(analysis.stageWait)}
        </Paragraph>
      )}
    </>
  );
}

type ArchivedMarkProps = { archive: ArchiveNote };

type CardActionProps = { isSelecting: boolean; item: ListedLot; onAction: LotActionHandler };

type LotCardProps = {
  isChecked: boolean;
  isSelecting: boolean;
  item: ListedLot;
  onAction: LotActionHandler;
  onChoose: (opportunityId: string, isChosen: boolean) => void;
};

type LotIdentityProps = { isSelecting: boolean; item: ListedLot };

type LotItemViewProps = { item: ListedLot };

type LotListProps = {
  items: ReadonlyArray<ListedLot>;
  onAction: LotActionHandler;
  selection: LotSelection | null;
};

export type LotSelection = {
  chosenIds: ReadonlySet<string>;
  onChange: (chosenIds: ReadonlySet<string>) => void;
};
