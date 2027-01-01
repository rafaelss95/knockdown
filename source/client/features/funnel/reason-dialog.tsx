import type { ReactNode } from 'react';
import type {
  BoardView,
  FunnelBoard,
  PendingMove,
} from '#source/client/features/funnel/funnel-moves';
import type { FormSubmit } from '#source/client/forms';
import { copy } from '#source/client/copy';
import { Button } from '#source/client/design-system/button';
import { Dialog } from '#source/client/design-system/dialog';
import { DialogForm } from '#source/client/design-system/dialog-form';
import { ProblemList } from '#source/client/design-system/problem-list';
import { TextField } from '#source/client/design-system/text-field';
import { windowRoute } from '#source/client/design-system/window-route';
import { MovedLots } from '#source/client/features/common/moved-lots';
import { formText, submittedForm } from '#source/client/forms';
import { lotTitle } from '#source/client/lot-summary';
import { useStoreValue } from '#source/client/store';
import { moveLotsTitle } from '#source/client/texts/selection-texts';
import { WindowName } from '#source/contract/app-addresses';
import { TextKind, textLimits } from '#source/domain/field-limits';

const emptyProblems: ReadonlyArray<string> = [];

export function ReasonDialog(props: ReasonDialogProps): ReactNode {
  const { board } = props;
  const pending = useStoreValue(board.view, (view) => view.pending);
  const isBusy = useStoreValue(board.view, (view) => view.busyId != null);
  const pendingId = pending?.card.item.opportunity.id ?? null;
  const problems = useStoreValue(board.view, (view) => problemsIn(view, pendingId));
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    if (pending == null) {
      return;
    }
    await board.move(pending.card, pending.to, formText(form, 'reason'));
  };
  return (
    <Dialog
      isOpen={pending != null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          board.closeReason();
        }
      }}
      route={reasonRoute(pending)}
      title={moveLotsTitle(1)}
    >
      <DialogForm.Root
        actions={
          <>
            <DialogForm.Cancel
              onClick={() => {
                board.closeReason();
              }}
            />
            <Button isBusy={isBusy} isSubmit>
              {copy.action.save}
            </Button>
          </>
        }
        onSubmit={submit}
      >
        {pending == null ? null : <PendingLot pending={pending} />}
        <TextField
          label={copy.common.reason}
          maximumLength={textLimits[TextKind.LINE].maximumLength}
          name="reason"
        />
        <ProblemList problems={problems} />
      </DialogForm.Root>
    </Dialog>
  );
}

function reasonRoute(pending: PendingMove | null): string {
  return pending == null
    ? WindowName.MOVE_REASON
    : windowRoute(WindowName.MOVE_REASON, pending.card.item.opportunity.id, pending.to);
}

export function MoveProblems(props: MoveProblemsProps): ReactNode {
  const failed = useStoreValue(props.board.view, (view) => view.problems);
  return <ProblemList key={failed?.opportunityId} problems={failed?.problems ?? emptyProblems} />;
}

function PendingLot({ pending }: PendingLotProps): ReactNode {
  const { id, lot } = pending.card.item.opportunity;
  return <MovedLots column={pending.to} lots={[{ id, title: lotTitle(lot) }]} />;
}

function problemsIn(view: BoardView, opportunityId: string | null): ReadonlyArray<string> {
  return view.problems?.opportunityId === opportunityId ? view.problems.problems : emptyProblems;
}

type MoveProblemsProps = { board: FunnelBoard };

type PendingLotProps = { pending: PendingMove };

type ReasonDialogProps = { board: FunnelBoard };
