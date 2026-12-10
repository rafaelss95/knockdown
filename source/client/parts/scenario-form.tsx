import type { JSX } from '@solidjs/web';
import type { LotPageView, ScenarioRequest } from '#source/contract/api.ts';
import type { LotAnalysis } from '#source/contract/shared.ts';
import { saveScenario } from '#source/client/api/lots.ts';
import { copy } from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { centsToField } from '#source/client/format.ts';
import {
  formText,
  optionalCents,
  optionalWholeNumber,
  submittedForm,
} from '#source/client/forms.ts';
import { EvidenceFields } from '#source/client/parts/evidence-fields.tsx';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { createViewAction } from '#source/client/parts/view-action.ts';
import { EvidenceClass } from '#source/domain/evidence.ts';

export function ScenarioForm(props: ScenarioFormProps): JSX.Element {
  const action = createViewAction<LotPageView>((view) => props.onView(view));
  const submit = async (event: SubmitEvent): Promise<void> => {
    const request = scenarioFrom(submittedForm(event));
    await action.run(async () => saveScenario(props.opportunityId, request));
  };
  return (
    <section aria-labelledby="scenario-title" class="panel">
      <h2 id="scenario-title">{copy.scenario}</h2>
      <form class="form" onSubmit={submit}>
        <label for="sale-price">{copy.salePrice}</label>
        <input
          defaultValue={centsToField(props.scenario.salePriceInCents)}
          id="sale-price"
          inputmode="decimal"
          name="salePrice"
          type="text"
        />
        <EvidenceFields
          evidenceClass={props.scenario.salePriceEvidence.evidenceClass}
          prefix="sale-price"
          source={props.scenario.salePriceEvidence.source}
        />
        <label for="months">{copy.monthsToSale}</label>
        <input
          defaultValue={
            props.scenario.monthsToSale == null ? '' : String(props.scenario.monthsToSale)
          }
          id="months"
          inputmode="numeric"
          name="monthsToSale"
          type="text"
        />
        <label for="planned-bid">{copy.plannedBid}</label>
        <input
          defaultValue={centsToField(props.scenario.plannedBidInCents)}
          id="planned-bid"
          inputmode="decimal"
          name="plannedBid"
          type="text"
        />
        <label for="target-profit">{copy.targetProfit}</label>
        <input
          defaultValue={centsToField(props.scenario.targetProfitInCents)}
          id="target-profit"
          inputmode="decimal"
          name="targetProfit"
          type="text"
        />
        <ProblemList problems={action.problems()} />
        <button class="button" disabled={action.isSaving()} type="submit">
          {copy.save}
        </button>
      </form>
    </section>
  );
}

function scenarioFrom(form: FormData): ScenarioRequest {
  return {
    monthsToSale: optionalWholeNumber(form, 'monthsToSale'),
    plannedBidInCents: optionalCents(form, 'plannedBid'),
    salePriceEvidence: {
      evidenceClass:
        enumValue(Object.values(EvidenceClass), formText(form, 'evidence')) ??
        EvidenceClass.MISSING,
      source: formText(form, 'source'),
    },
    salePriceInCents: optionalCents(form, 'salePrice'),
    targetProfitInCents: optionalCents(form, 'targetProfit') ?? 0,
  };
}

type ScenarioFormProps = {
  onView: (view: LotPageView) => void;
  opportunityId: string;
  scenario: LotAnalysis['scenario'];
};
