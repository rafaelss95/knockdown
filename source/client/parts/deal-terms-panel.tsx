import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
import type { LotPageView } from '#source/contract/api.ts';
import { saveDealTerms } from '#source/client/api/lots.ts';
import { copy, purchaseStructureLabel } from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { formText, submittedForm } from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
import { PurchaseStructure } from '#source/domain/group.ts';
import { DealAssumption } from '#source/domain/review.ts';

export function DealTermsPanel(props: DealTermsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const isReviewed: boolean = props.view.analysis.reviews.some((entry) =>
    entry.review.subjects.includes(DealAssumption.PURCHASE_STRUCTURE),
  );
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    await action.run(async () =>
      saveDealTerms(props.view.opportunity.id, {
        exitRule: formText(form, 'exitRule'),
        purchaseStructure: enumValue(
          Object.values(PurchaseStructure),
          formText(form, 'purchaseStructure'),
        ),
      }),
    );
  };
  return (
    <section aria-labelledby="terms-title" className="panel">
      <h2 id="terms-title">{copy.dealTerms}</h2>
      <form className="form" key={contentKey(props.view.opportunity)} onSubmit={submit}>
        <label htmlFor="purchase-structure">{copy.purchaseStructure}</label>
        <select id="purchase-structure" name="purchaseStructure">
          <option value="">-</option>
          {Object.values(PurchaseStructure).map((structure) => (
            <option
              key={structure}
              selected={props.view.opportunity.purchaseStructure === structure}
              value={structure}
            >
              {purchaseStructureLabel(structure)}
            </option>
          ))}
        </select>
        <p className="muted">
          {isReviewed ? copy.reviewedByLawyer : copy.purchaseStructurePending}
        </p>
        <label htmlFor="exit-rule">{copy.exitRule}</label>
        <textarea defaultValue={props.view.opportunity.exitRule} id="exit-rule" name="exitRule" />
        <ProblemList problems={action.problems()} />
        <button className="button" disabled={action.isSaving()} type="submit">
          {copy.save}
        </button>
      </form>
    </section>
  );
}

type DealTermsPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
