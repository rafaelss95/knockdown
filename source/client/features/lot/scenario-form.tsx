import type { ReactNode } from 'react';
import type { LotPageView, ScenarioRequest } from '#source/contract/api';
import type { LotAnalysis } from '#source/contract/shared';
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
import { enumValue } from '#source/client/enums';
import { useViewAction } from '#source/client/features/common/view-action';
import { EvidenceFields } from '#source/client/features/lot/evidence-fields';
import { centsToField, moneyOrDash } from '#source/client/format';
import { formText, optionalCents, optionalWholeNumber } from '#source/client/forms';
import { screenCopy } from '#source/client/texts/screen-copy';
import { EvidenceClass } from '#source/domain/evidence';

export function ScenarioForm(props: ScenarioFormProps): ReactNode {
  const action = useViewAction<LotPageView>(props.onView);
  const { scenario } = props;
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
        onSubmit={async (form) =>
          action.run(async () => saveScenario(props.opportunityId, scenarioFrom(form)))
        }
        problems={action.problems()}
        route="scenario"
        title={screenCopy.scenario.edit}
        triggerIcon={PenIcon}
        triggerLabel={screenCopy.scenario.edit}
        triggerSize={ButtonSize.SMALL}
      >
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
            defaultValue={scenario.monthsToSale == null ? '' : String(scenario.monthsToSale)}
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
