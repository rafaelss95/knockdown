import type { ReactNode } from 'react';
import type { OpportunityListItem } from '#source/contract/shared';
import {
  applyToSelectedText,
  copy,
  pipelineColumnLabel,
  selectedLotsText,
} from '#source/client/copy';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { ChevronDownIcon } from '#source/client/design-system/icon';
import { Menu, MenuAction, MenuNote, MenuTriggerLook } from '#source/client/design-system/menu';
import { SelectionBar } from '#source/client/design-system/selection-bar';
import {
  classifyColumns,
  LotAction,
  useLotActions,
} from '#source/client/features/lots/lot-actions';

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
        {classifyBlockedReason == null ? null : (
          <Button
            disabledReason={classifyBlockedReason}
            size={ButtonSize.SMALL}
            trailingIcon={ChevronDownIcon}
          >
            {copy.pipeline.classify}
          </Button>
        )}
        {classifyBlockedReason != null ? null : (
          <Menu label={copy.pipeline.classify} look={MenuTriggerLook.PRIMARY}>
            <MenuNote>{applyToSelectedText(chosenCount)}</MenuNote>
            {classifyColumns.map((column) => (
              <MenuAction key={column} onClick={() => actions.handleClassify(column)}>
                {pipelineColumnLabel(column)}
              </MenuAction>
            ))}
          </Menu>
        )}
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

type AllChoice = { isChecked: boolean; label: string; onChange: (isChecked: boolean) => void };

type SelectionActionsProps = {
  allChoice: AllChoice | null;
  chosenItems: readonly OpportunityListItem[];
  groupId: string;
  isShown: boolean;
  onClear: () => void;
  onDone: () => void;
};
