import type { ReactNode } from 'react';
import type { ChecklistRequest, LotPageView } from '#source/contract/api';
import type { ChecklistAnswer, ChecklistEntry } from '#source/domain/diligence';
import { answerChecklist } from '#source/client/api/lots';
import { checklistLabel, checklistStatusLabel, copy } from '#source/client/copy';
import { dialogRoute } from '#source/client/design-system/dialog-route';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { Space } from '#source/client/design-system/layout';
import { List, ListItem, ListLook } from '#source/client/design-system/list';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { SelectField } from '#source/client/design-system/select-field';
import { TextField } from '#source/client/design-system/text-field';
import { enumValue } from '#source/client/enums';
import { useViewAction } from '#source/client/features/common/view-action';
import { formText } from '#source/client/forms';
import { contentKey } from '#source/client/keys';
import { checklist, ChecklistStatus } from '#source/domain/diligence';

const statusOptions = Object.values(ChecklistStatus).map((status) => ({
  label: checklistStatusLabel(status),
  value: status,
}));

export function ChecklistPanel(props: ChecklistPanelProps): ReactNode {
  const answerOf = (entry: ChecklistEntry): ChecklistAnswer | null =>
    props.view.analysis.checklistAnswers.find((answer) => answer.item === entry.item) ?? null;
  return props.view.opportunity.lot.saleType ? (
    <Panel look={PanelStyle.PLAIN} title={copy.checklist}>
      <List gap={Space.NONE} look={ListLook.FLUSH}>
        {checklist(props.view.opportunity.lot.saleType).map((entry) => (
          <ChecklistItemView
            key={contentKey(entry)}
            answer={answerOf(entry)}
            entry={entry}
            onView={props.onView}
            opportunityId={props.view.opportunity.id}
          />
        ))}
      </List>
    </Panel>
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
    <ListItem>
      <FormDialog
        doneText={copy.checklistAnswerSaved}
        isSaving={action.isSaving()}
        onSubmit={async (form) =>
          action.run(async () => answerChecklist(props.opportunityId, answer(form)))
        }
        problems={action.problems()}
        route={dialogRoute('checklist', props.entry.item)}
        submitLabel={copy.save}
        title={checklistLabel(props.entry.item)}
        triggerLabel={checklistLabel(props.entry.item)}
        triggerRow={{
          badge: props.entry.needsLawyer ? copy.needsLawyer : null,
          note: answerText(props.answer),
          title: checklistLabel(props.entry.item),
        }}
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
    </ListItem>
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
