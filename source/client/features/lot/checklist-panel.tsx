import type { ReactNode } from 'react';
import type { ChecklistRequest, LotPageView } from '#source/contract/api.ts';
import type { ChecklistAnswer, ChecklistEntry } from '#source/domain/diligence.ts';
import { answerChecklist } from '#source/client/api/lots.ts';
import { checklistLabel, checklistStatusLabel, copy } from '#source/client/copy.ts';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { TextField } from '#source/client/design-system/fields/text-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { enumValue } from '#source/client/enums.ts';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { formText } from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import { checklist, ChecklistStatus } from '#source/domain/diligence.ts';

const statusOptions = Object.values(ChecklistStatus).map((status) => ({
  label: checklistStatusLabel(status),
  value: status,
}));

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
  const answer = (form: FormData): ChecklistRequest => ({
    item: props.entry.item,
    note: formText(form, 'note'),
    source: formText(form, 'source'),
    status:
      enumValue(Object.values(ChecklistStatus), formText(form, 'status')) ?? ChecklistStatus.OPEN,
  });
  return (
    <li data-critical={String(props.entry.isCritical)}>
      <FormDialog
        isSaving={action.isSaving()}
        onSubmit={async (form) =>
          action.run(async () => answerChecklist(props.opportunityId, answer(form)))
        }
        problems={action.problems()}
        submitLabel={copy.save}
        title={checklistLabel(props.entry.item)}
        triggerContent={
          <>
            <span className="row-trigger-title">
              {checklistLabel(props.entry.item)}
              {props.entry.needsLawyer ? <span className="badge">{copy.needsLawyer}</span> : null}
            </span>
            <span className="row-trigger-note">{answerText(props.answer)}</span>
          </>
        }
        triggerLabel={checklistLabel(props.entry.item)}
      >
        <SelectField
          defaultValue={props.answer?.status ?? ChecklistStatus.OPEN}
          label={copy.bidStatus}
          name="status"
          options={statusOptions}
        />
        <TextField defaultValue={props.answer?.note ?? ''} label={copy.note} name="note" />
        <TextField defaultValue={props.answer?.source ?? ''} label={copy.source} name="source" />
      </FormDialog>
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
