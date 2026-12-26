import type { ReactNode } from 'react';
import type { CheckChoice } from '#source/client/design-system/stretched-checkbox';
import type { ListedLot } from '#source/contract/shared';
import { copy } from '#source/client/copy';
import { Button, ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { KanbanIcon } from '#source/client/design-system/icon';
import { Space, Stack } from '#source/client/design-system/layout';
import { SelectionBar } from '#source/client/design-system/selection-bar';
import { LotAction } from '#source/client/features/lots/lot-actions';
import {
  archiveTitle,
  moveLotsTitle,
  selectedLotsText,
} from '#source/client/texts/selection-texts';
import { LotStatus } from '#source/domain/lot-status';

export function SelectionActions(props: SelectionActionsProps): ReactNode {
  const chosenCount = props.chosenItems.length;
  return (
    <Stack gap={Space.NONE}>
      <SelectionBar
        allChoice={props.allChoice}
        count={selectedLotsText(chosenCount)}
        isShown={props.isShown}
      >
        <ChoiceActions
          choice={choiceOf(props.chosenItems, props.statuses)}
          chosenCount={chosenCount}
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
      <Stack gap={Space.XLARGE}>{props.children}</Stack>
    </Stack>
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
  chosenItems: ReadonlyArray<ListedLot>,
  statuses: ReadonlyArray<LotStatus>,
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
  const { chosenCount, isRestoring, onAction } = props;
  switch (props.choice) {
    case LotChoice.ACTIVE:
      return (
        <ActiveLotActions
          chosenCount={chosenCount}
          disabledReason={undefined}
          onAction={onAction}
        />
      );
    case LotChoice.ARCHIVED:
      return (
        <RestoreAction disabledReason={undefined} isRestoring={isRestoring} onAction={onAction} />
      );
    case LotChoice.MIXED:
      return (
        <ActiveLotActions
          chosenCount={chosenCount}
          disabledReason={copy.lot.mixedChoice}
          onAction={onAction}
        />
      );
    case LotChoice.NONE:
      return (
        <ActiveLotActions
          chosenCount={chosenCount}
          disabledReason={copy.lot.chooseFirst}
          onAction={onAction}
        />
      );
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

function ActiveLotActions(props: ActiveLotActionsProps): ReactNode {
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
        {moveLotsTitle(props.chosenCount)}
      </Button>
      <Button
        disabledReason={props.disabledReason}
        look={ButtonLook.SECONDARY}
        onClick={() => {
          props.onAction(LotAction.ARCHIVE);
        }}
        size={ButtonSize.SMALL}
      >
        {archiveTitle(props.chosenCount)}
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

type ActiveLotActionsProps = {
  chosenCount: number;
  disabledReason: string | undefined;
  onAction: (action: LotAction) => void;
};

type ChoiceActionsProps = {
  choice: LotChoice;
  chosenCount: number;
  isRestoring: boolean;
  onAction: (action: LotAction) => void;
};

type RestoreActionProps = {
  disabledReason: string | undefined;
  isRestoring: boolean;
  onAction: (action: LotAction) => void;
};

type SelectionActionsProps = {
  allChoice: CheckChoice | null;
  children: ReactNode;
  chosenItems: ReadonlyArray<ListedLot>;
  isRestoring: boolean;
  isShown: boolean;
  onAction: (action: LotAction) => void;
  onClear: () => void;
  statuses: ReadonlyArray<LotStatus>;
};
