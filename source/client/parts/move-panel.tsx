import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
import type { LotPageView } from '#source/contract/api.ts';
import { moveCard } from '#source/client/api/lots.ts';
import { boardColumnLabel, copy } from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { FormError, formText, submittedForm } from '#source/client/forms.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
import { boardColumns } from '#source/domain/board.ts';

export function MovePanel(props: MovePanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    await action.run(async () => {
      const to = enumValue(boardColumns(), formText(form, 'to'));
      if (to == null) {
        throw new FormError(['column']);
      }
      return moveCard(props.view.opportunity.id, { reason: formText(form, 'reason'), to });
    });
  };
  return (
    <section aria-labelledby="move-title" className="panel">
      <h2 id="move-title">{copy.move}</h2>
      <form className="form" onSubmit={submit}>
        <label htmlFor="move-to">{copy.board}</label>
        <select id="move-to" name="to">
          {boardColumns().map((column) => (
            <option
              key={column}
              selected={props.view.opportunity.boardColumn === column}
              value={column}
            >
              {boardColumnLabel(column)}
            </option>
          ))}
        </select>
        <label htmlFor="move-reason">{copy.reason}</label>
        <input id="move-reason" name="reason" type="text" />
        <ProblemList problems={action.problems()} />
        <button className="button" disabled={action.isSaving()} type="submit">
          {copy.move}
        </button>
      </form>
    </section>
  );
}

type MovePanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
