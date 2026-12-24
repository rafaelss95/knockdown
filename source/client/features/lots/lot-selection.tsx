import type { ReactNode } from 'react';
import type { LotActions } from '#source/client/features/lots/lot-actions';
import type { OpportunityListItem } from '#source/contract/shared';
import { copy } from '#source/client/copy';
import { Button, ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { KanbanIcon } from '#source/client/design-system/icon';
import { SelectionBar } from '#source/client/design-system/selection-bar';
import { LotAction, useLotActions } from '#source/client/features/lots/lot-actions';
import { selectedLotsText } from '#source/client/texts/sentences';
import { LotStatus } from '#source/domain/lot-status';

export function SelectionActions(props: SelectionActionsProps): ReactNode {
  const actions = useLotActions(
    { groupId: props.groupId, onDone: props.onDone },
    props.chosenItems,
  );
  const chosenCount = props.chosenItems.length;
  return (
    <>
      <SelectionBar
        allChoice={props.allChoice}
        count={selectedLotsText(chosenCount)}
        isShown={props.isShown}
      >
        <ChoiceActions actions={actions} choice={choiceOf(props.chosenItems, props.statuses)} />
        {chosenCount === 0 ? null : (
          <Button
            look={ButtonLook.SECONDARY}
            onClick={() => {
              props.onClear();
            }}
            size={ButtonSize.SMALL}
          >
            {copy.action.clearSelection}
          </Button>
        )}
      </SelectionBar>
      {actions.feedback}
    </>
  );
}

enum LotChoice {
  ACTIVE = 'active',
  ARCHIVED = 'archived',
  MIXED = 'mixed',
  NONE = 'none',
  NONE_ARCHIVED = 'none-archived',
}

function choiceOf(
  chosenItems: readonly OpportunityListItem[],
  statuses: readonly LotStatus[],
): LotChoice {
  const archivedCount = chosenItems.filter((item) => item.archive != null).length;
  if (chosenItems.length === 0) {
    return statuses.includes(LotStatus.ACTIVE) ? LotChoice.NONE : LotChoice.NONE_ARCHIVED;
  }
  if (archivedCount === 0) {
    return LotChoice.ACTIVE;
  }
  return archivedCount === chosenItems.length ? LotChoice.ARCHIVED : LotChoice.MIXED;
}

function ChoiceActions(props: ChoiceActionsProps): ReactNode {
  switch (props.choice) {
    case LotChoice.ACTIVE:
      return <ActiveLotActions actions={props.actions} disabledReason={undefined} />;
    case LotChoice.ARCHIVED:
      return <RestoreAction actions={props.actions} disabledReason={undefined} />;
    case LotChoice.MIXED:
      return <ActiveLotActions actions={props.actions} disabledReason={copy.lot.mixedChoice} />;
    case LotChoice.NONE:
      return <ActiveLotActions actions={props.actions} disabledReason={copy.lot.chooseFirst} />;
    case LotChoice.NONE_ARCHIVED:
      return <RestoreAction actions={props.actions} disabledReason={copy.lot.chooseFirst} />;
  }
}

function ActiveLotActions(props: LotActionProps): ReactNode {
  return (
    <>
      <Button
        disabledReason={props.disabledReason}
        icon={KanbanIcon}
        onClick={props.actions.handleMove}
        size={ButtonSize.SMALL}
      >
        {copy.action.move}
      </Button>
      <Button
        disabledReason={props.disabledReason}
        look={ButtonLook.SECONDARY}
        onClick={props.actions.handleArchive}
        size={ButtonSize.SMALL}
      >
        {copy.action.archive}
      </Button>
    </>
  );
}

function RestoreAction(props: LotActionProps): ReactNode {
  return (
    <Button
      disabledReason={props.disabledReason}
      isBusy={props.actions.busyAction === LotAction.RESTORE}
      look={ButtonLook.SECONDARY}
      onClick={props.actions.handleRestore}
      size={ButtonSize.SMALL}
    >
      {copy.action.restore}
    </Button>
  );
}

type AllChoice = { isChecked: boolean; label: string; onChange: (isChecked: boolean) => void };

type SelectionActionsProps = {
  allChoice: AllChoice | null;
  chosenItems: readonly OpportunityListItem[];
  groupId: string;
  isShown: boolean;
  onClear: () => void;
  onDone: () => void;
  statuses: readonly LotStatus[];
};

type ChoiceActionsProps = { actions: LotActions; choice: LotChoice };

type LotActionProps = { actions: LotActions; disabledReason: string | undefined };
