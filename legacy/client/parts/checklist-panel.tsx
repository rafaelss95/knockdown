import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import type { LotPageView } from "#source/contract/api.ts";
import type { ChecklistAnswer, ChecklistEntry } from "#source/domain/diligence.ts";
import { answerChecklist } from "#source/client/api/lots.ts";
import { checklistLabel, checklistStatusLabel, copy } from "#source/client/copy.ts";
import { enumValue } from "#source/client/enums.ts";
import { formText, submittedForm } from "#source/client/forms.ts";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { createViewAction } from "#source/client/parts/view-action.ts";
import { checklist, ChecklistStatus } from "#source/domain/diligence.ts";

export function ChecklistPanel(props: ChecklistPanelProps): JSX.Element {
  const answerOf = (entry: ChecklistEntry): ChecklistAnswer | null =>
    props.view.analysis.checklistAnswers.find((answer) => answer.item === entry.item) ?? null;
  return (
    <Show when={props.view.opportunity.lot.saleType}>
      {(saleType) => (
        <section aria-labelledby="checklist-title" class="panel">
          <h2 id="checklist-title">{copy.checklist}</h2>
          <ul class="stack">
            <For each={checklist(saleType())}>
              {(entry) => (
                <ChecklistItemView
                  answer={answerOf(entry)}
                  entry={entry}
                  onView={props.onView}
                  opportunityId={props.view.opportunity.id}
                />
              )}
            </For>
          </ul>
        </section>
      )}
    </Show>
  );
}

function ChecklistItemView(props: ChecklistItemViewProps): JSX.Element {
  const action = createViewAction<LotPageView>((view) => props.onView(view));
  const submit = async (event: SubmitEvent): Promise<void> => {
    const form = submittedForm(event);
    const status =
      enumValue(Object.values(ChecklistStatus), formText(form, "status")) ?? ChecklistStatus.OPEN;
    await action.run(async () =>
      answerChecklist(props.opportunityId, {
        item: props.entry.item,
        note: formText(form, "note"),
        source: formText(form, "source"),
        status,
      }),
    );
  };
  return (
    <li data-critical={String(props.entry.isCritical)}>
      <details>
        <summary>
          {checklistLabel(props.entry.item)}
          <Show when={props.entry.needsLawyer}>
            {" "}
            <span class="badge">{copy.needsLawyer}</span>
          </Show>{" "}
          · {answerText(props.answer)}
        </summary>
        <form class="form form-inline" onSubmit={submit}>
          <label for={`status-${props.entry.item}`}>{copy.bidStatus}</label>
          <select id={`status-${props.entry.item}`} name="status">
            <For each={Object.values(ChecklistStatus)}>
              {(status) => (
                <option
                  selected={(props.answer?.status ?? ChecklistStatus.OPEN) === status}
                  value={status}
                >
                  {checklistStatusLabel(status)}
                </option>
              )}
            </For>
          </select>
          <label for={`note-${props.entry.item}`}>{copy.note}</label>
          <input
            defaultValue={props.answer?.note ?? ""}
            id={`note-${props.entry.item}`}
            name="note"
            type="text"
          />
          <label for={`source-${props.entry.item}`}>{copy.source}</label>
          <input
            defaultValue={props.answer?.source ?? ""}
            id={`source-${props.entry.item}`}
            name="source"
            type="text"
          />
          <ProblemList problems={action.problems()} />
          <button class="button" disabled={action.isSaving()} type="submit">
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
    answer?.note ?? "",
    answer?.source ?? "",
  ];
  return parts.filter((part) => part.length > 0).join(" · ");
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
