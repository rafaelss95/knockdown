import type { ReactNode } from 'react';
import type { LotPageView, ScenarioRequest } from '#source/contract/api.ts';
import type { LotAnalysis } from '#source/contract/shared.ts';
import { saveScenario } from '#source/client/api/lots.ts';
import { copy } from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { centsToField, moneyOrDash } from '#source/client/format.ts';
import { formText, optionalCents, optionalWholeNumber } from '#source/client/forms.ts';
import { ButtonSize } from '#source/client/parts/button.tsx';
import { EvidenceFields } from '#source/client/parts/evidence-fields.tsx';
import { TextField, TextKind } from '#source/client/parts/fields.tsx';
import { FigureList } from '#source/client/parts/figure-list.tsx';
import { FormDialog } from '#source/client/parts/form-dialog.tsx';
import { IconKind } from '#source/client/parts/icon.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
import { EvidenceClass } from '#source/domain/evidence.ts';

export function ScenarioForm(props: ScenarioFormProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const { scenario } = props;
  return (
    <section aria-labelledby="scenario-title" className="panel">
      <h2 id="scenario-title">{copy.scenario}</h2>
      <FigureList
        figures={[
          { label: copy.salePrice, value: moneyOrDash(scenario.salePriceInCents) },
          {
            label: copy.monthsToSale,
            value: scenario.monthsToSale == null ? '-' : String(scenario.monthsToSale),
          },
          { label: copy.plannedBid, value: moneyOrDash(scenario.plannedBidInCents) },
          { label: copy.targetProfit, value: moneyOrDash(scenario.targetProfitInCents) },
        ]}
      />
      <FormDialog
        isSaving={action.isSaving()}
        onSubmit={async (form) =>
          action.run(async () => saveScenario(props.opportunityId, scenarioFrom(form)))
        }
        problems={action.problems()}
        submitLabel={copy.save}
        title={copy.editScenario}
        triggerIcon={IconKind.PEN}
        triggerLabel={copy.editScenario}
        triggerSize={ButtonSize.SMALL}
      >
        <TextField
          defaultValue={centsToField(scenario.salePriceInCents)}
          kind={TextKind.DECIMAL}
          label={copy.salePrice}
          name="salePrice"
        />
        <EvidenceFields
          evidenceClass={scenario.salePriceEvidence.evidenceClass}
          source={scenario.salePriceEvidence.source}
        />
        <div className="field-row">
          <TextField
            defaultValue={scenario.monthsToSale == null ? '' : String(scenario.monthsToSale)}
            kind={TextKind.NUMERIC}
            label={copy.monthsToSale}
            name="monthsToSale"
          />
          <TextField
            defaultValue={centsToField(scenario.plannedBidInCents)}
            kind={TextKind.DECIMAL}
            label={copy.plannedBid}
            name="plannedBid"
          />
        </div>
        <TextField
          defaultValue={centsToField(scenario.targetProfitInCents)}
          kind={TextKind.DECIMAL}
          label={copy.targetProfit}
          name="targetProfit"
        />
      </FormDialog>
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
