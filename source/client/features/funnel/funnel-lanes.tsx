import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import type { FunnelLane, FunnelMoves } from '#source/client/features/funnel/funnel-moves';
import type { FormSubmit } from '#source/client/forms';
import type { FunnelView } from '#source/contract/api';
import type { OpportunityListItem } from '#source/contract/shared';
import { copy } from '#source/client/copy';
import { Badge } from '#source/client/design-system/badge';
import { Button, ButtonSize, ButtonLook, HandleButton } from '#source/client/design-system/button';
import { Callout } from '#source/client/design-system/callout';
import { Dialog, DialogForm, Sheet } from '#source/client/design-system/dialog';
import { EmptyState } from '#source/client/design-system/empty-state';
import { PauseIcon, StopIcon } from '#source/client/design-system/icon';
import {
  Kanban,
  KanbanCard,
  KanbanCards,
  KanbanColumn,
  KanbanSlot,
} from '#source/client/design-system/kanban';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { LiveRegion } from '#source/client/design-system/live-region';
import { Menu } from '#source/client/design-system/menu';
import { ProblemList } from '#source/client/design-system/problem-list';
import { StretchedLink } from '#source/client/design-system/stretched-link';
import { TextField } from '#source/client/design-system/text-field';
import { Thumbnail } from '#source/client/design-system/thumbnail';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize, TextWeight } from '#source/client/design-system/typography';
import { MovedLots } from '#source/client/features/common/moved-lots';
import { TargetForm } from '#source/client/features/common/target-form';
import { verdictIcon, verdictTextTone } from '#source/client/features/common/verdict-badge';
import { funnelLanes } from '#source/client/features/funnel/funnel-moves';
import { StageDeadline } from '#source/client/features/funnel/stage-deadline';
import { moneyOrDash } from '#source/client/format';
import { formText, submittedForm } from '#source/client/forms';
import { lotTitle } from '#source/client/lot-summary';
import { lotPath } from '#source/client/paths';
import {
  moveCardLabel,
  moveReasonLabel,
  funnelColumnLabel,
  verdictLabel,
} from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  discardedByText,
  discardedCountText,
  lotNumberText,
  moveLotsTitle,
} from '#source/client/texts/sentences';
import { textLimits, TextKind } from '#source/domain/field-limits';
import { FunnelColumn, funnelColumns } from '#source/domain/funnel';
import { Verdict } from '#source/domain/verdict';

enum CardLook {
  COLUMN = 'column',
  GROUPED_COLUMN = 'grouped-column',
  SHEET = 'sheet',
}

export function FunnelLanes(props: FunnelLanesProps): ReactNode {
  return (
    <>
      <LiveRegion>{props.moves.announcement()}</LiveRegion>
      <Kanban isDragging={props.moves.drag.draggedId() != null}>
        {funnelLanes.map((lane) => (
          <FunnelLaneSection key={lane.target} lane={lane} moves={props.moves} />
        ))}
      </Kanban>
      <ReasonDialog items={props.items} moves={props.moves} />
    </>
  );
}

export function FunnelPause(props: FunnelPauseProps): ReactNode {
  return (
    <Callout
      action={
        props.isAdmin ? (
          <TargetForm
            assumptions={props.assumptions}
            groupId={props.groupId}
            onView={() => {
              props.onChanged();
            }}
            triggerLook={ButtonLook.TEXT}
          />
        ) : null
      }
      icon={PauseIcon}
      tone={Tone.WARNING}
    >
      {copy.funnel.paused}
    </Callout>
  );
}

function FunnelLaneSection(props: FunnelLaneProps): ReactNode {
  const { lane } = props;
  const items = lane.columns.flatMap((column) => props.moves.itemsIn(column));
  const isTarget = props.moves.isDropTarget(lane.target, lane.columns);
  return (
    <KanbanColumn
      columnId={lane.target}
      count={items.length}
      isDropTarget={isTarget}
      isHighlighted={lane.target === FunnelColumn.READY_TO_BID}
      label={lane.label}
      note={lane.note}
    >
      <KanbanCards>
        {items.map((item) => (
          <FunnelCard
            item={item}
            key={item.opportunity.id}
            look={lane.columns.length > 1 ? CardLook.GROUPED_COLUMN : CardLook.COLUMN}
            moves={props.moves}
            note={null}
          />
        ))}
        {isTarget ? <KanbanSlot key="slot" label={copy.import.dropHere} /> : null}
      </KanbanCards>
    </KanbanColumn>
  );
}

export function DiscardedLots(props: DiscardedLotsProps): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  const items = props.moves.itemsIn(FunnelColumn.DISCARDED);
  return (
    <>
      <Button
        icon={StopIcon}
        isExpanded={isOpen}
        look={ButtonLook.SECONDARY}
        onClick={() => {
          setIsOpen(true);
        }}
        size={ButtonSize.SMALL}
      >
        {discardedCountText(items.length)}
      </Button>
      <Sheet
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        route="discarded"
        title={copy.funnel.discardedLots}
      >
        {items.length === 0 ? (
          <EmptyState
            icon={StopIcon}
            text={copy.funnel.discardedEmptyText}
            title={copy.funnel.discardedEmpty}
          />
        ) : (
          <KanbanCards>
            {items.map((item) => (
              <FunnelCard
                item={item}
                key={item.opportunity.id}
                look={CardLook.SHEET}
                moves={props.moves}
                note={discardText(
                  props.notes.find((note) => note.opportunityId === item.opportunity.id) ?? null,
                )}
              />
            ))}
          </KanbanCards>
        )}
      </Sheet>
    </>
  );
}

function FunnelCard(props: FunnelCardProps): ReactNode {
  const handle = useRef<HTMLButtonElement | null>(null);
  const opportunityId = props.item.opportunity.id;
  const { lot } = props.item.opportunity;
  const title = lotTitle(lot);
  const { verdict } = props.item.analysis.judgment;
  const current = props.moves.columnOf(props.item);
  const choose = (): void => {
    if (props.moves.drag.consumeDrag()) {
      return;
    }
    props.moves.toggleChooser(opportunityId);
  };
  const isDragged = props.moves.drag.draggedId() === opportunityId;
  return (
    <KanbanCard
      cardId={opportunityId}
      dragOffset={isDragged ? props.moves.drag.offset() : null}
      isBusy={props.moves.busyId() === opportunityId}
      isHighlighted={verdict === Verdict.WORTHWHILE}
    >
      <StretchedLink href={lotPath(opportunityId)} label={title} />
      <CardBody column={current} item={props.item} look={props.look} note={props.note} />
      <StageDeadline stage={props.item.analysis.upcomingStage} />
      <HandleButton
        isExpanded={props.moves.chooserId() === opportunityId}
        label={moveCardLabel(title)}
        onClick={choose}
        onPointerDown={(event) => {
          props.moves.drag.press(opportunityId, event);
        }}
        ref={handle}
        tooltip={copy.action.move}
      />
      <Menu.Anchored
        anchor={handle}
        isOpen={props.moves.chooserId() === opportunityId}
        label={copy.action.moveTo}
        onClose={() => {
          props.moves.closeChooser();
        }}
      >
        {funnelColumns
          .filter((column) => column !== current)
          .map((column) => (
            <Menu.Action
              key={column}
              onClick={() => {
                props.moves.request(props.item, column);
              }}
            >
              {funnelColumnLabel(column)}
            </Menu.Action>
          ))}
      </Menu.Anchored>
      <ProblemList problems={props.moves.problemsOf(opportunityId)} />
    </KanbanCard>
  );
}

function discardText(note: DiscardNote | null): string | null {
  if (note == null) {
    return null;
  }
  if (note.automaticReason != null) {
    return `${copy.funnel.discardedAutomatically}: ${moveReasonLabel(note.automaticReason)}`;
  }
  return note.movedByName == null ? null : discardedByText(note.movedByName, note.reasonText ?? '');
}

function CardBody(props: CardBodyProps): ReactNode {
  switch (props.look) {
    case CardLook.COLUMN:
      return <CardSummary item={props.item} />;
    case CardLook.GROUPED_COLUMN:
      return (
        <>
          <CardSummary item={props.item} />
          <Badge tone={Tone.NEUTRAL}>{funnelColumnLabel(props.column)}</Badge>
        </>
      );
    case CardLook.SHEET:
      return (
        <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM}>
          <Thumbnail
            alt={`${screenCopy.photo.caption} ${lotTitle(props.item.opportunity.lot)}`}
            source={props.item.opportunity.lot.photoLink}
          />
          <Stack gap={Space.XXSMALL} isGrowing>
            <CardSummary item={props.item} />
            {props.note == null ? null : (
              <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
                {props.note}
              </Paragraph>
            )}
          </Stack>
        </Stack>
      );
  }
}

function CardSummary(props: CardSummaryProps): ReactNode {
  const { lot } = props.item.opportunity;
  const { verdict } = props.item.analysis.judgment;
  return (
    <>
      <Stack
        align={Alignment.END}
        direction={Direction.ROW}
        gap={Space.SMALL}
        justify={Justification.BETWEEN}
      >
        <Text isSingleLine size={TextSize.TINY} tone={Emphasis.FAINT}>
          {lotNumberText(lot.sourceIdentifier)}
        </Text>
        <Text
          icon={verdictIcon(verdict)}
          isSingleLine
          size={TextSize.TINY}
          tone={verdictTextTone(verdict)}
          weight={TextWeight.BOLD}
        >
          {verdictLabel(verdict)}
        </Text>
      </Stack>
      <Paragraph size={TextSize.CAPTION} weight={TextWeight.SEMIBOLD}>
        {lotTitle(lot)}
      </Paragraph>
      <Paragraph isNumeric size={TextSize.TINY}>
        {moneyOrDash(lot.priceInCents)}
      </Paragraph>
    </>
  );
}

function ReasonDialog(props: ReasonDialogProps): ReactNode {
  const pending = props.moves.pending();
  const item = props.items.find((each) => each.opportunity.id === pending?.opportunityId) ?? null;
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    if (pending == null || item == null) {
      return;
    }
    await props.moves.move(item, pending.to, formText(form, 'reason'));
  };
  return (
    <Dialog
      isOpen={pending != null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          props.moves.closeReason();
        }
      }}
      route="move-reason"
      title={moveLotsTitle(1)}
    >
      <DialogForm.Root
        actions={
          <>
            <DialogForm.Cancel
              onClick={() => {
                props.moves.closeReason();
              }}
            />
            <Button isBusy={props.moves.busyId() != null} isSubmit>
              {copy.action.save}
            </Button>
          </>
        }
        onSubmit={submit}
      >
        {pending == null || item == null ? null : (
          <MovedLots
            column={pending.to}
            lots={[{ id: item.opportunity.id, title: lotTitle(item.opportunity.lot) }]}
          />
        )}
        <TextField
          label={copy.common.reason}
          maximumLength={textLimits[TextKind.LINE].maximumLength}
          name="reason"
        />
        <ProblemList
          problems={pending == null ? [] : props.moves.problemsOf(pending.opportunityId)}
        />
      </DialogForm.Root>
    </Dialog>
  );
}

type FunnelLaneProps = { lane: FunnelLane; moves: FunnelMoves };

type CardBodyProps = {
  column: FunnelColumn;
  item: OpportunityListItem;
  look: CardLook;
  note: string | null;
};

type CardSummaryProps = { item: OpportunityListItem };

type DiscardNote = FunnelView['discards'][number];

type DiscardedLotsProps = { moves: FunnelMoves; notes: readonly DiscardNote[] };

type FunnelCardProps = {
  item: OpportunityListItem;
  look: CardLook;
  moves: FunnelMoves;
  note: string | null;
};

type ReasonDialogProps = { items: readonly OpportunityListItem[]; moves: FunnelMoves };

type FunnelLanesProps = { items: readonly OpportunityListItem[]; moves: FunnelMoves };

type FunnelPauseProps = {
  assumptions: FunnelView['group']['assumptions'];
  groupId: string;
  isAdmin: boolean;
  onChanged: () => void;
};
