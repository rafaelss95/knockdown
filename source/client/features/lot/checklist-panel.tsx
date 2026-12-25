import type { ReactNode } from 'react';
import type { ChecklistRequest, LotPageView } from '#source/contract/api';
import type { ChecklistAnswer, ChecklistEntry } from '#source/domain/diligence';
import { answerChecklist } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { dialogRoute } from '#source/client/design-system/dialog-route';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { Space } from '#source/client/design-system/layout';
import { List, ListLook } from '#source/client/design-system/list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { SelectField } from '#source/client/design-system/select-field';
import { TextField } from '#source/client/design-system/text-field';
import { enumValue } from '#source/client/enums';
import { optionsOf } from '#source/client/features/common/select-options';
import { useViewAction } from '#source/client/features/common/view-action';
import { formText } from '#source/client/forms';
import { contentKey } from '#source/client/keys';
import { checklistLabel, checklistAnswerStatusLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { ChecklistAnswerStatus } from '#source/domain/diligence';
import { textLimits, TextKind } from '#source/domain/field-limits';

const answerStatusOptions = optionsOf(
  Object.values(ChecklistAnswerStatus),
  checklistAnswerStatusLabel,
);

export function ChecklistPanel(props: ChecklistPanelProps): ReactNode {
  const answerOf = (entry: ChecklistEntry): ChecklistAnswer | null =>
    props.view.analysis.checklistAnswers.find((answer) => answer.item === entry.item) ?? null;
  return props.view.opportunity.lot.saleType != null ? (
    <Panel look={PanelLook.PLAIN} title={screenCopy.checklist.title}>
      <List.Root gap={Space.NONE} look={ListLook.FLUSH}>
        {props.view.analysis.checklist.map((entry) => (
          <ChecklistItemView
            answer={answerOf(entry)}
            entry={entry}
            key={contentKey(entry)}
            onView={props.onView}
            opportunityId={props.view.opportunity.id}
          />
        ))}
      </List.Root>
    </Panel>
  ) : null;
}

function ChecklistItemView(props: ChecklistItemViewProps): ReactNode {
  const action = useViewAction<LotPageView>(props.onView);
  const answer = (form: FormData): ChecklistRequest => ({
    answerStatus:
      enumValue(Object.values(ChecklistAnswerStatus), formText(form, 'answerStatus')) ??
      ChecklistAnswerStatus.OPEN,
    item: props.entry.item,
    note: formText(form, 'note'),
    source: formText(form, 'source'),
  });
  return (
    <List.Item>
      <FormDialog
        doneText={screenCopy.checklist.answerSaved}
        isSaving={action.isSaving()}
        onSubmit={async (form) =>
          action.run(async () => answerChecklist(props.opportunityId, answer(form)))
        }
        problems={action.problems()}
        route={dialogRoute('checklist', props.entry.item)}
        title={checklistLabel(props.entry.item)}
        triggerLabel={checklistLabel(props.entry.item)}
        triggerRow={{
          badge: props.entry.needsLawyer ? screenCopy.review.needsLawyer : null,
          note: answerText(props.answer),
          title: checklistLabel(props.entry.item),
        }}
      >
        <SelectField
          defaultValue={props.answer?.answerStatus ?? ChecklistAnswerStatus.OPEN}
          label={copy.bid.progressStatus}
          name="answerStatus"
          options={answerStatusOptions}
        />
        <TextField
          defaultValue={props.answer?.note ?? ''}
          label={copy.common.note}
          maximumLength={textLimits[TextKind.DESCRIPTION].maximumLength}
          name="note"
        />
        <TextField
          defaultValue={props.answer?.source ?? ''}
          label={copy.lot.source}
          maximumLength={textLimits[TextKind.DESCRIPTION].maximumLength}
          name="source"
        />
      </FormDialog>
    </List.Item>
  );
}

function answerText(answer: ChecklistAnswer | null): string {
  const parts = [
    checklistAnswerStatusLabel(answer?.answerStatus ?? ChecklistAnswerStatus.OPEN),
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

type ChecklistPanelProps = { onView: (view: LotPageView) => void; view: LotPageView };
