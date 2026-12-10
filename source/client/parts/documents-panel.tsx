import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
import type { LotPageView } from '#source/contract/api.ts';
import { saveDocuments } from '#source/client/api/lots.ts';
import { copy } from '#source/client/copy.ts';
import { formText, submittedForm } from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';

export function DocumentsPanel(props: DocumentsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const submit = async (event: FormSubmit): Promise<void> => {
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
    <section aria-labelledby="documents-title" className="panel">
      <h2 id="documents-title">{copy.documents}</h2>
      <form className="form" key={contentKey(props.view.opportunity)} onSubmit={submit}>
        <label htmlFor="source-link">{copy.sourceLink}</label>
        <input
          defaultValue={props.view.opportunity.lot.link}
          id="source-link"
          name="sourceLink"
          type="url"
        />
        <label htmlFor="notice-link">{copy.noticeLink}</label>
        <input
          defaultValue={props.view.opportunity.noticeLink}
          id="notice-link"
          name="noticeLink"
          type="url"
        />
        <label htmlFor="record-link">{copy.propertyRecordLink}</label>
        <input
          defaultValue={props.view.opportunity.propertyRecordLink}
          id="record-link"
          name="propertyRecordLink"
          type="url"
        />
        <ProblemList problems={action.problems()} />
        <button className="button" disabled={action.isSaving()} type="submit">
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
