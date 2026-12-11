import type { ReactNode } from 'react';
import type { LotPageView, ScenarioRequest } from '#source/contract/api.ts';
import type { LotAnalysis } from '#source/contract/shared.ts';
import { saveScenario } from '#source/client/api/lots.ts';
import { copy } from '#source/client/copy.ts';
import { ButtonSize } from '#source/client/design-system/button.tsx';
import { MoneyField } from '#source/client/design-system/fields/money-field.tsx';
import { NumberField } from '#source/client/design-system/fields/number-field.tsx';
import { FigureList } from '#source/client/design-system/figure-list.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { FieldRow } from '#source/client/design-system/form-section.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { enumValue } from '#source/client/enums.ts';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { EvidenceFields } from '#source/client/features/lot/evidence-fields.tsx';
import { centsToField, moneyOrDash } from '#source/client/format.ts';
import { formText, optionalCents, optionalWholeNumber } from '#source/client/forms.ts';
import { EvidenceClass } from '#source/domain/evidence.ts';

export function ScenarioForm(props: ScenarioFormProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const { scenario } = props;
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.scenario}>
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
        <MoneyField
          defaultValue={centsToField(scenario.salePriceInCents)}
          label={copy.salePrice}
          name="salePrice"
        />
        <EvidenceFields
          evidenceClass={scenario.salePriceEvidence.evidenceClass}
          source={scenario.salePriceEvidence.source}
        />
        <FieldRow>
          <NumberField
            defaultValue={scenario.monthsToSale == null ? '' : String(scenario.monthsToSale)}
            label={copy.monthsToSale}
            name="monthsToSale"
          />
          <MoneyField
            defaultValue={centsToField(scenario.plannedBidInCents)}
            label={copy.plannedBid}
            name="plannedBid"
          />
        </FieldRow>
        <MoneyField
          defaultValue={centsToField(scenario.targetProfitInCents)}
          label={copy.targetProfit}
          name="targetProfit"
        />
      </FormDialog>
    </Panel>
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
