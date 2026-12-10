import type { JSX } from '@solidjs/web';
import type { LotPageView } from '#source/contract/api.ts';
import { saveDocuments } from '#source/client/api/lots.ts';
import { copy } from '#source/client/copy.ts';
import { formText, submittedForm } from '#source/client/forms.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { createViewAction } from '#source/client/parts/view-action.ts';

export function DocumentsPanel(props: DocumentsPanelProps): JSX.Element {
  const action = createViewAction<LotPageView>((view) => props.onView(view));
  const submit = async (event: SubmitEvent): Promise<void> => {
    const form = submittedForm(event);
    await action.run(async () =>
      saveDocuments(props.view.opportunity.id, {
        noticeLink: formText(form, 'noticeLink'),
        propertyRecordLink: formText(form, 'propertyRecordLink'),
        sourceLink: formText(form, 'sourceLink'),
      }),
    );
  };
  return (
    <section aria-labelledby="documents-title" class="panel">
      <h2 id="documents-title">{copy.documents}</h2>
      <form class="form" onSubmit={submit}>
        <label for="source-link">{copy.sourceLink}</label>
        <input
          defaultValue={props.view.opportunity.lot.link}
          id="source-link"
          name="sourceLink"
          type="url"
        />
        <label for="notice-link">{copy.noticeLink}</label>
        <input
          defaultValue={props.view.opportunity.noticeLink}
          id="notice-link"
          name="noticeLink"
          type="url"
        />
        <label for="record-link">{copy.propertyRecordLink}</label>
        <input
          defaultValue={props.view.opportunity.propertyRecordLink}
          id="record-link"
          name="propertyRecordLink"
          type="url"
        />
        <ProblemList problems={action.problems()} />
        <button class="button" disabled={action.isSaving()} type="submit">
          {copy.save}
        </button>
      </form>
    </section>
  );
}

type DocumentsPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
