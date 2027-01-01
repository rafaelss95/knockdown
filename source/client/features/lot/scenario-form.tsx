import type { ReactNode } from 'react';
import type { LotPageView, ScenarioRequest } from '#source/contract/api';
import { saveScenario } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { ButtonSize } from '#source/client/design-system/button';
import { FigureList } from '#source/client/design-system/figure-list';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { FieldRow } from '#source/client/design-system/form-section';
import { PenIcon } from '#source/client/design-system/icon';
import { MoneyField } from '#source/client/design-system/money-field';
import { NumberField } from '#source/client/design-system/number-field';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { useViewAction } from '#source/client/features/common/view-action';
import { EvidenceFields, evidenceFrom } from '#source/client/features/lot/evidence-fields';
import { centsToField, countToField, moneyOrDash } from '#source/client/format';
import { optionalCents, optionalWholeNumber } from '#source/client/forms';
import { screenCopy } from '#source/client/texts/screen-copy';
import { WindowName } from '#source/contract/app-addresses';

export function ScenarioForm(props: ScenarioFormProps): ReactNode {
  const action = useViewAction<LotPageView>(props.onView);
  const { analysis, opportunity } = props.view;
  const { scenario } = analysis;
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.scenario.title}>
      <FigureList
        figures={[
          { label: copy.lot.salePrice, value: moneyOrDash(scenario.salePriceInCents) },
          {
            label: screenCopy.scenario.monthsToSale,
            value: scenario.monthsToSale == null ? '-' : String(scenario.monthsToSale),
          },
          { label: copy.bid.planned, value: moneyOrDash(scenario.plannedBidInCents) },
          {
            label: screenCopy.verdict.targetProfit,
            value: moneyOrDash(scenario.targetProfitInCents),
          },
        ]}
      />
      <FormDialog
        doneText={screenCopy.scenario.saved}
        isSaving={action.isSaving()}
        onSubmit={(form) => action.run(() => saveScenario(opportunity.id, scenarioFrom(form)))}
        problems={action.problems()}
        route={WindowName.SCENARIO}
        title={screenCopy.scenario.edit}
        triggerIcon={PenIcon}
        triggerLabel={screenCopy.scenario.edit}
        triggerSize={ButtonSize.SMALL}
      >
        <ScenarioFields scenario={scenario} />
      </FormDialog>
    </Panel>
  );
}

function scenarioFrom(form: FormData): ScenarioRequest {
  return {
    monthsToSale: optionalWholeNumber(form, 'monthsToSale'),
    plannedBidInCents: optionalCents(form, 'plannedBid'),
    salePriceEvidence: evidenceFrom(form),
    salePriceInCents: optionalCents(form, 'salePrice'),
    targetProfitInCents: optionalCents(form, 'targetProfit') ?? 0,
  };
}

function ScenarioFields({ scenario }: ScenarioFieldsProps): ReactNode {
  return (
    <>
      <MoneyField
        defaultValue={centsToField(scenario.salePriceInCents)}
        label={copy.lot.salePrice}
        name="salePrice"
      />
      <EvidenceFields
        evidenceClass={scenario.salePriceEvidence.evidenceClass}
        source={scenario.salePriceEvidence.source}
      />
      <FieldRow>
        <NumberField
          defaultValue={countToField(scenario.monthsToSale)}
          label={screenCopy.scenario.monthsToSale}
          name="monthsToSale"
        />
        <MoneyField
          defaultValue={centsToField(scenario.plannedBidInCents)}
          label={copy.bid.planned}
          name="plannedBid"
        />
      </FieldRow>
      <MoneyField
        defaultValue={centsToField(scenario.targetProfitInCents)}
        label={screenCopy.verdict.targetProfit}
        name="targetProfit"
      />
    </>
  );
}

type ScenarioFieldsProps = { scenario: LotPageView['analysis']['scenario'] };

type ScenarioFormProps = { onView: (view: LotPageView) => void; view: LotPageView };
