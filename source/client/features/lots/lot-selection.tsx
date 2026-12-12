import type { ReactNode } from 'react';
import type { LotActions } from '#source/client/features/lots/lot-actions';
import type { OpportunityListItem } from '#source/contract/shared';
import { copy, selectedLotsText } from '#source/client/copy';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { KanbanIcon } from '#source/client/design-system/icon';
import { SelectionBar } from '#source/client/design-system/selection-bar';
import { LotAction, useLotActions } from '#source/client/features/lots/lot-actions';
import { LotStatus } from '#source/domain/lot-status';

export function SelectionActions(props: SelectionActionsProps): ReactNode {
  const actions = useLotActions(
    { groupId: props.groupId, onDone: props.onDone },
    props.chosenItems,
  );
  const chosenCount = props.chosenItems.length;
  const emptyReason = chosenCount === 0 ? copy.lot.chooseFirst : undefined;
  return (
    <>
      <SelectionBar
        allChoice={props.allChoice}
        count={selectedLotsText(chosenCount)}
        isShown={props.isShown}
      >
        <StatusActions actions={actions} emptyReason={emptyReason} status={props.status} />
        {chosenCount === 0 ? null : (
          <Button
            onClick={() => {
              props.onClear();
            }}
            size={ButtonSize.SMALL}
            tone={ButtonTone.SECONDARY}
          >
            {copy.action.clearSelection}
          </Button>
        )}
      </SelectionBar>
      {actions.feedback}
    </>
  );
}

function StatusActions(props: StatusActionsProps): ReactNode {
  switch (props.status) {
    case LotStatus.ACTIVE:
      return (
        <>
          <Button
            disabledReason={props.emptyReason}
            icon={KanbanIcon}
            onClick={props.actions.handleClassify}
            size={ButtonSize.SMALL}
          >
            {copy.pipeline.classify}
          </Button>
          <Button
            disabledReason={props.emptyReason}
            onClick={props.actions.handleArchive}
            size={ButtonSize.SMALL}
            tone={ButtonTone.SECONDARY}
          >
            {copy.action.archive}
          </Button>
        </>
      );
    case LotStatus.ARCHIVED:
      return (
        <Button
          disabledReason={props.emptyReason}
          isBusy={props.actions.busyAction === LotAction.RESTORE}
          onClick={props.actions.handleRestore}
          size={ButtonSize.SMALL}
          tone={ButtonTone.SECONDARY}
        >
          {copy.action.restore}
        </Button>
      );
  }
}

type AllChoice = { isChecked: boolean; label: string; onChange: (isChecked: boolean) => void };

type SelectionActionsProps = {
  allChoice: AllChoice | null;
  chosenItems: readonly OpportunityListItem[];
  groupId: string;
  isShown: boolean;
  onClear: () => void;
  onDone: () => void;
  status: LotStatus;
};

type StatusActionsProps = {
  actions: LotActions;
  emptyReason: string | undefined;
  status: LotStatus;
};
