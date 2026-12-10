import type { JSX } from '@solidjs/web';
import { For } from 'solid-js';
import type { LotPageView } from '#source/contract/api.ts';
import { moveCard } from '#source/client/api/lots.ts';
import { boardColumnLabel, copy } from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { FormError, formText, submittedForm } from '#source/client/forms.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { createViewAction } from '#source/client/parts/view-action.ts';
import { boardColumns } from '#source/domain/board.ts';

export function MovePanel(props: MovePanelProps): JSX.Element {
  const action = createViewAction<LotPageView>((view) => props.onView(view));
  const submit = async (event: SubmitEvent): Promise<void> => {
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
    <section aria-labelledby="move-title" class="panel">
      <h2 id="move-title">{copy.move}</h2>
      <form class="form" onSubmit={submit}>
        <label for="move-to">{copy.board}</label>
        <select id="move-to" name="to">
          <For each={boardColumns()}>
            {(column) => (
              <option selected={props.view.opportunity.boardColumn === column} value={column}>
                {boardColumnLabel(column)}
              </option>
            )}
          </For>
        </select>
        <label for="move-reason">{copy.reason}</label>
        <input id="move-reason" name="reason" type="text" />
        <ProblemList problems={action.problems()} />
        <button class="button" disabled={action.isSaving()} type="submit">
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
