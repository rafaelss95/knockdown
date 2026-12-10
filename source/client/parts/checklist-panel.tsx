import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
import type { LotPageView } from '#source/contract/api.ts';
import type { ChecklistAnswer, ChecklistEntry } from '#source/domain/diligence.ts';
import { answerChecklist } from '#source/client/api/lots.ts';
import { checklistLabel, checklistStatusLabel, copy } from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { formText, submittedForm } from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
import { checklist, ChecklistStatus } from '#source/domain/diligence.ts';

export function ChecklistPanel(props: ChecklistPanelProps): ReactNode {
  const answerOf = (entry: ChecklistEntry): ChecklistAnswer | null =>
    props.view.analysis.checklistAnswers.find((answer) => answer.item === entry.item) ?? null;
  return props.view.opportunity.lot.saleType ? (
    <section aria-labelledby="checklist-title" className="panel">
      <h2 id="checklist-title">{copy.checklist}</h2>
      <ul className="stack">
        {checklist(props.view.opportunity.lot.saleType).map((entry) => (
          <ChecklistItemView
            key={contentKey(entry)}
            answer={answerOf(entry)}
            entry={entry}
            onView={props.onView}
            opportunityId={props.view.opportunity.id}
          />
        ))}
      </ul>
    </section>
  ) : null;
}

function ChecklistItemView(props: ChecklistItemViewProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    const status =
      enumValue(Object.values(ChecklistStatus), formText(form, 'status')) ?? ChecklistStatus.OPEN;
    await action.run(async () =>
      answerChecklist(props.opportunityId, {
        item: props.entry.item,
        note: formText(form, 'note'),
        source: formText(form, 'source'),
        status,
      }),
    );
  };
  return (
    <li data-critical={String(props.entry.isCritical)}>
      <details>
        <summary>
          {checklistLabel(props.entry.item)}
          {props.entry.needsLawyer ? (
            <>
              {' '}
              <span className="badge">{copy.needsLawyer}</span>
            </>
          ) : null}{' '}
          · {answerText(props.answer)}
        </summary>
        <form className="form form-inline" key={contentKey(props.answer)} onSubmit={submit}>
          <label htmlFor={`status-${props.entry.item}`}>{copy.bidStatus}</label>
          <select id={`status-${props.entry.item}`} name="status">
            {Object.values(ChecklistStatus).map((status) => (
              <option
                key={status}
                selected={(props.answer?.status ?? ChecklistStatus.OPEN) === status}
                value={status}
              >
                {checklistStatusLabel(status)}
              </option>
            ))}
          </select>
          <label htmlFor={`note-${props.entry.item}`}>{copy.note}</label>
          <input
            defaultValue={props.answer?.note ?? ''}
            id={`note-${props.entry.item}`}
            name="note"
            type="text"
          />
          <label htmlFor={`source-${props.entry.item}`}>{copy.source}</label>
          <input
            defaultValue={props.answer?.source ?? ''}
            id={`source-${props.entry.item}`}
            name="source"
            type="text"
          />
          <ProblemList problems={action.problems()} />
          <button className="button" disabled={action.isSaving()} type="submit">
            {copy.save}
          </button>
        </form>
      </details>
    </li>
  );
}

function answerText(answer: ChecklistAnswer | null): string {
  const parts = [
    checklistStatusLabel(answer?.status ?? ChecklistStatus.OPEN),
    answer?.note ?? '',
    answer?.source ?? '',
  ];
  return parts.filter((part) => part.length > 0).join(' · ');
}

type ChecklistItemViewProps = {
  answer: ChecklistAnswer | null;
  entry: ChecklistEntry;
  onView: (view: LotPageView) => void;
  opportunityId: string;
};

type ChecklistPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
