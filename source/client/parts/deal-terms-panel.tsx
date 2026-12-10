import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import type { LotPageView } from "#source/contract/api.ts";
import { saveDealTerms } from "#source/client/api/lots.ts";
import { copy, purchaseStructureLabel } from "#source/client/copy.ts";
import { enumValue } from "#source/client/enums.ts";
import { formText, submittedForm } from "#source/client/forms.ts";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { createViewAction } from "#source/client/parts/view-action.ts";
import { PurchaseStructure } from "#source/domain/group.ts";
import { DealAssumption } from "#source/domain/review.ts";

export function DealTermsPanel(props: DealTermsPanelProps): JSX.Element {
  const action = createViewAction<LotPageView>((view) => props.onView(view));
  const isReviewed = (): boolean =>
    props.view.analysis.reviews.some((entry) =>
      entry.review.subjects.includes(DealAssumption.PURCHASE_STRUCTURE),
    );
  const submit = async (event: SubmitEvent): Promise<void> => {
    const form = submittedForm(event);
    await action.run(async () =>
      saveDealTerms(props.view.opportunity.id, {
        exitRule: formText(form, "exitRule"),
        purchaseStructure: enumValue(
          Object.values(PurchaseStructure),
          formText(form, "purchaseStructure"),
        ),
      }),
    );
  };
  return (
    <section aria-labelledby="terms-title" class="panel">
      <h2 id="terms-title">{copy.dealTerms}</h2>
      <form class="form" onSubmit={submit}>
        <label for="purchase-structure">{copy.purchaseStructure}</label>
        <select id="purchase-structure" name="purchaseStructure">
          <option value="">-</option>
          <For each={Object.values(PurchaseStructure)}>
            {(structure) => (
              <option
                selected={props.view.opportunity.purchaseStructure === structure}
                value={structure}
              >
                {purchaseStructureLabel(structure)}
              </option>
            )}
          </For>
        </select>
        <p class="muted">{isReviewed() ? copy.reviewedByLawyer : copy.purchaseStructurePending}</p>
        <label for="exit-rule">{copy.exitRule}</label>
        <textarea defaultValue={props.view.opportunity.exitRule} id="exit-rule" name="exitRule" />
        <ProblemList problems={action.problems()} />
        <button class="button" disabled={action.isSaving()} type="submit">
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
