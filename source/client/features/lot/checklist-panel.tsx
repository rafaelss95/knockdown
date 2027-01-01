import type { ReactNode } from 'react';
import type { ChecklistRequest, LotPageView } from '#source/contract/api';
import type { ChecklistAnswer, ChecklistEntry } from '#source/domain/diligence';
import { answerChecklist } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { Space } from '#source/client/design-system/layout';
import { List, ListLook } from '#source/client/design-system/list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { SelectField } from '#source/client/design-system/select-field';
import { TextField } from '#source/client/design-system/text-field';
import { windowRoute } from '#source/client/design-system/window-route';
import { enumValue } from '#source/client/enums';
import { optionsOf } from '#source/client/features/common/select-options';
import { useViewAction } from '#source/client/features/common/view-action';
import { formText } from '#source/client/forms';
import { contentKey } from '#source/client/keys';
import { checklistLabel, checklistAnswerStatusLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { WindowName } from '#source/contract/app-addresses';
import { ChecklistAnswerStatus } from '#source/domain/diligence';
import { textLimits, TextKind } from '#source/domain/field-limits';

const answerStatusOptions = optionsOf(
  Object.values(ChecklistAnswerStatus),
  checklistAnswerStatusLabel,
);

export function ChecklistPanel(props: ChecklistPanelProps): ReactNode {
  const { analysis, opportunity } = props.view;
  const answerOf = (entry: ChecklistEntry): ChecklistAnswer | null =>
    analysis.checklistAnswers.find((answer) => answer.item === entry.item) ?? null;
  return opportunity.lot.saleType == null ? null : (
    <Panel look={PanelLook.PLAIN} title={screenCopy.checklist.title}>
      <List.Root gap={Space.NONE} look={ListLook.FLUSH}>
        {analysis.checklist.map((entry) => (
          <ChecklistItemView
            answer={answerOf(entry)}
            entry={entry}
            key={contentKey(entry)}
            onView={props.onView}
            opportunityId={opportunity.id}
          />
        ))}
      </List.Root>
    </Panel>
  );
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
        onSubmit={(form) => action.run(() => answerChecklist(props.opportunityId, answer(form)))}
        problems={action.problems()}
        route={windowRoute(WindowName.CHECKLIST, props.entry.item)}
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
