import type { ReactNode } from 'react';
import type { ListedLot } from '#source/contract/shared';
import { copy } from '#source/client/copy';
import { Button, ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { KanbanIcon } from '#source/client/design-system/icon';
import { SelectionBar } from '#source/client/design-system/selection-bar';
import { LotAction } from '#source/client/features/lots/lot-actions';
import { selectedLotsText } from '#source/client/texts/sentences';
import { LotStatus } from '#source/domain/lot-status';

export function SelectionActions(props: SelectionActionsProps): ReactNode {
  const chosenCount = props.chosenItems.length;
  return (
    <SelectionBar
      allChoice={props.allChoice}
      count={selectedLotsText(chosenCount)}
      isShown={props.isShown}
    >
      <ChoiceActions
        choice={choiceOf(props.chosenItems, props.statuses)}
        isRestoring={props.isRestoring}
        onAction={props.onAction}
      />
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
  );
}

enum LotChoice {
  ACTIVE = 'active',
  ARCHIVED = 'archived',
  MIXED = 'mixed',
  NONE = 'none',
  NONE_ARCHIVED = 'none-archived',
}

function choiceOf(chosenItems: readonly ListedLot[], statuses: readonly LotStatus[]): LotChoice {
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
  const { isRestoring, onAction } = props;
  switch (props.choice) {
    case LotChoice.ACTIVE:
      return <ActiveLotActions disabledReason={undefined} onAction={onAction} />;
    case LotChoice.ARCHIVED:
      return (
        <RestoreAction disabledReason={undefined} isRestoring={isRestoring} onAction={onAction} />
      );
    case LotChoice.MIXED:
      return <ActiveLotActions disabledReason={copy.lot.mixedChoice} onAction={onAction} />;
    case LotChoice.NONE:
      return <ActiveLotActions disabledReason={copy.lot.chooseFirst} onAction={onAction} />;
    case LotChoice.NONE_ARCHIVED:
      return (
        <RestoreAction
          disabledReason={copy.lot.chooseFirst}
          isRestoring={isRestoring}
          onAction={onAction}
        />
      );
  }
}

function ActiveLotActions(props: LotActionProps): ReactNode {
  return (
    <>
      <Button
        disabledReason={props.disabledReason}
        icon={KanbanIcon}
        onClick={() => {
          props.onAction(LotAction.MOVE);
        }}
        size={ButtonSize.SMALL}
      >
        {copy.funnel.move}
      </Button>
      <Button
        disabledReason={props.disabledReason}
        look={ButtonLook.SECONDARY}
        onClick={() => {
          props.onAction(LotAction.ARCHIVE);
        }}
        size={ButtonSize.SMALL}
      >
        {copy.action.archive}
      </Button>
    </>
  );
}

function RestoreAction(props: RestoreActionProps): ReactNode {
  return (
    <Button
      disabledReason={props.disabledReason}
      isBusy={props.isRestoring}
      look={ButtonLook.SECONDARY}
      onClick={() => {
        props.onAction(LotAction.RESTORE);
      }}
      size={ButtonSize.SMALL}
    >
      {copy.action.restore}
    </Button>
  );
}

type AllChoice = { isChecked: boolean; label: string; onChange: (isChecked: boolean) => void };

type SelectionActionsProps = {
  allChoice: AllChoice | null;
  chosenItems: readonly ListedLot[];
  isRestoring: boolean;
  isShown: boolean;
  onAction: (action: LotAction) => void;
  onClear: () => void;
  statuses: readonly LotStatus[];
};

type ChoiceActionsProps = {
  choice: LotChoice;
  isRestoring: boolean;
  onAction: (action: LotAction) => void;
};

type LotActionProps = { disabledReason: string | undefined; onAction: (action: LotAction) => void };

type RestoreActionProps = {
  disabledReason: string | undefined;
  isRestoring: boolean;
  onAction: (action: LotAction) => void;
};
