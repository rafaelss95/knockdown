import type { ReactNode } from 'react';
import type { OpportunityListItem } from '#source/contract/shared';
import { copy, selectedLotsText } from '#source/client/copy';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { KanbanIcon } from '#source/client/design-system/icon';
import { SelectionBar } from '#source/client/design-system/selection-bar';
import { LotAction, useLotActions } from '#source/client/features/lots/lot-actions';

export function SelectionActions(props: SelectionActionsProps): ReactNode {
  const actions = useLotActions(
    { groupId: props.groupId, onDone: props.onDone },
    props.chosenItems,
  );
  const chosenCount = props.chosenItems.length;
  const hasArchived = props.chosenItems.some((item) => item.archive != null);
  const classifyBlockedReason = blockedClassification(chosenCount, hasArchived);
  const isArchiveShown =
    chosenCount === 0 || props.chosenItems.some((item) => item.archive == null);
  return (
    <>
      <SelectionBar
        allChoice={props.allChoice}
        count={selectedLotsText(chosenCount)}
        isShown={props.isShown}
      >
        <Button
          disabledReason={classifyBlockedReason ?? undefined}
          icon={KanbanIcon}
          onClick={actions.handleClassify}
          size={ButtonSize.SMALL}
        >
          {copy.pipeline.classify}
        </Button>
        {isArchiveShown ? (
          <Button
            disabledReason={chosenCount === 0 ? copy.lot.chooseFirst : undefined}
            onClick={actions.handleArchive}
            size={ButtonSize.SMALL}
            tone={ButtonTone.SECONDARY}
          >
            {copy.action.archive}
          </Button>
        ) : null}
        {hasArchived ? (
          <Button
            isBusy={actions.busyAction === LotAction.RESTORE}
            onClick={actions.handleRestore}
            size={ButtonSize.SMALL}
            tone={ButtonTone.SECONDARY}
          >
            {copy.action.restore}
          </Button>
        ) : null}
        {chosenCount === 0 ? null : (
          <Button
            onClick={() => props.onClear()}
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

function blockedClassification(chosenCount: number, hasArchived: boolean): string | null {
  if (chosenCount === 0) {
    return copy.lot.chooseFirst;
  }
  return hasArchived ? copy.lot.restoreFirst : null;
}

type AllChoice = {
  readonly isChecked: boolean;
  readonly label: string;
  readonly onChange: (isChecked: boolean) => void;
};

type SelectionActionsProps = {
  readonly allChoice: AllChoice | null;
  readonly chosenItems: readonly OpportunityListItem[];
  readonly groupId: string;
  readonly isShown: boolean;
  readonly onClear: () => void;
  readonly onDone: () => void;
};
