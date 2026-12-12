import type { ReactNode } from 'react';
import { useState } from 'react';
import type { AssumptionsRequest, SettingsView } from '#source/contract/api';
import type { CityPrice } from '#source/contract/shared';
import { saveAssumptions, settlePipeline } from '#source/client/api/groups';
import { assumedLotText, copy, defaultPlaceholder } from '#source/client/copy';
import { ButtonSize } from '#source/client/design-system/button';
import { FigureList } from '#source/client/design-system/figure-list';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { FieldRow, Fieldset } from '#source/client/design-system/form-section';
import { PenIcon } from '#source/client/design-system/icon';
import { MoneyField } from '#source/client/design-system/money-field';
import { NumberField } from '#source/client/design-system/number-field';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { PercentField } from '#source/client/design-system/percent-field';
import { TextField } from '#source/client/design-system/text-field';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { useViewAction } from '#source/client/features/common/view-action';
import { AdminAction } from '#source/client/features/members/admin-action';
import { basisPointsToField, centsToField, parseCents } from '#source/client/format';
import {
  formTexts,
  optionalBasisPoints,
  optionalCents,
  optionalWholeNumber,
} from '#source/client/forms';
import { contentKey } from '#source/client/keys';
import { defaultAssumptions } from '#source/contract/shared';

enum AssumptionUnit {
  MONEY = 'money',
  MONTHS = 'months',
  PERCENT = 'percent',
}

const assumptionFields: readonly AssumptionField[] = [
  {
    label: copy.verdict.targetReturn,
    name: 'targetReturnInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  {
    label: copy.lot.appraisalShare,
    name: 'appraisalShareInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  { label: copy.scenario.monthsToSale, name: 'monthsToSale', unit: AssumptionUnit.MONTHS },
  {
    label: copy.assumption.commission,
    name: 'auctioneerCommissionInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  {
    label: copy.assumption.transferTax,
    name: 'propertyTransferTaxInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  { label: copy.assumption.deed, name: 'deedAndRegistrationInCents', unit: AssumptionUnit.MONEY },
  {
    label: copy.assumption.legalAdvisory,
    name: 'legalAdvisoryInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  { label: copy.assumption.documents, name: 'documentsInCents', unit: AssumptionUnit.MONEY },
  {
    label: copy.assumption.renovationPerSquareMeter,
    name: 'renovationPerSquareMeterInCents',
    unit: AssumptionUnit.MONEY,
  },
  { label: copy.assumption.renovation, name: 'renovationInCents', unit: AssumptionUnit.MONEY },
  {
    label: copy.assumption.condominiumFee,
    name: 'condominiumFeePerMonthInCents',
    unit: AssumptionUnit.MONEY,
  },
  {
    label: copy.assumption.propertyTax,
    name: 'municipalPropertyTaxPerMonthInCents',
    unit: AssumptionUnit.MONEY,
  },
  { label: copy.assumption.eviction, name: 'evictionInCents', unit: AssumptionUnit.MONEY },
  { label: copy.assumption.evictionFees, name: 'evictionFeesInCents', unit: AssumptionUnit.MONEY },
  {
    label: copy.assumption.brokerage,
    name: 'brokerageInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  {
    label: copy.assumption.incomeTax,
    name: 'incomeTaxInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
];

export function AssumptionsPanel(props: SettingsPartProps): ReactNode {
  const saved = props.view.details.group.assumptions;
  const action = useViewAction<SettingsView>((view) => props.onView(view));
  const [isOpen, setIsOpen] = useState(false);
  const submit = async (form: FormData): Promise<boolean> => {
    const request: AssumptionsDraft = { ...saved };
    for (const field of assumptionFields) {
      request[field.name] = typedAssumption(form, field);
    }
    request.cityPrices = typedCityPrices(form);
    const isSaved = await action.run(async () => saveAssumptions(props.groupId, request));
    if (isSaved) {
      await settlePipeline(props.groupId);
    }
    return isSaved;
  };
  return (
    <Panel
      action={
        props.view.isAdmin ? (
          <FormDialog
            doneText={copy.assumption.saved}
            isOpen={isOpen}
            isSaving={action.isSaving()}
            onOpenChange={setIsOpen}
            onSubmit={submit}
            problems={action.problems()}
            route={AdminAction.ASSUMPTIONS}
            title={copy.assumption.edit}
            triggerIcon={PenIcon}
            triggerLabel={copy.assumption.edit}
            triggerSize={ButtonSize.SMALL}
          >
            <FieldRow>
              {assumptionFields.map((field) => (
                <AssumptionInput
                  defaultValue={assumptionText(saved[field.name], field.unit)}
                  key={field.name}
                  label={field.label}
                  name={field.name}
                  placeholder={defaultText(field) ?? undefined}
                  unit={field.unit}
                />
              ))}
            </FieldRow>
            <Fieldset legend={copy.assumption.cityPrices}>
              {[...saved.cityPrices, null].map((price) => (
                <FieldRow key={contentKey(price)}>
                  <TextField
                    defaultValue={price?.city ?? ''}
                    label={copy.address.city}
                    name="pricedCity"
                  />
                  <TextField
                    defaultValue={price?.state ?? ''}
                    label={copy.address.state}
                    name="pricedState"
                  />
                  <TextField
                    defaultValue={price?.neighborhood ?? ''}
                    label={copy.address.neighborhood}
                    name="pricedNeighborhood"
                  />
                  <MoneyField
                    defaultValue={centsToField(price?.pricePerSquareMeterInCents ?? null)}
                    label={copy.common.pricePerSquareMeter}
                    name="cityPricePerSquareMeter"
                  />
                </FieldRow>
              ))}
            </Fieldset>
          </FormDialog>
        ) : null
      }
      look={PanelStyle.PLAIN}
      title={copy.assumption.title}
    >
      <Paragraph size={TextSize.SMALL}>{assumedLotText(props.view.assumedLotCount)}</Paragraph>
      <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
        {copy.assumption.help}
      </Paragraph>
      <FigureList
        figures={assumptionFields
          .filter((field) => saved[field.name] != null)
          .map((field) => ({
            label: field.label,
            value: assumptionText(saved[field.name], field.unit),
          }))}
      />
    </Panel>
  );
}

function typedCityPrices(form: FormData): CityPrice[] {
  const states = formTexts(form, 'pricedState');
  const neighborhoods = formTexts(form, 'pricedNeighborhood');
  const prices = formTexts(form, 'cityPricePerSquareMeter');
  const cityPrices: CityPrice[] = [];
  for (const [index, city] of formTexts(form, 'pricedCity').entries()) {
    if (city.trim().length === 0) {
      continue;
    }
    cityPrices.push({
      city,
      neighborhood: neighborhoods[index] ?? '',
      pricePerSquareMeterInCents: parseCents(prices[index] ?? '') ?? -1,
      state: states[index] ?? '',
    });
  }
  return cityPrices;
}

function typedAssumption(form: FormData, field: AssumptionField): number | null {
  switch (field.unit) {
    case AssumptionUnit.MONEY:
      return optionalCents(form, field.name);
    case AssumptionUnit.MONTHS:
      return optionalWholeNumber(form, field.name);
    case AssumptionUnit.PERCENT:
      return optionalBasisPoints(form, field.name);
  }
}

function defaultText(field: AssumptionField): string | null {
  const value = defaultAssumptions()[field.name];
  return value == null ? null : defaultPlaceholder(assumptionText(value, field.unit));
}

function assumptionText(value: number | null, unit: AssumptionUnit): string {
  switch (unit) {
    case AssumptionUnit.MONEY:
      return centsToField(value);
    case AssumptionUnit.MONTHS:
      return value == null ? '' : String(value);
    case AssumptionUnit.PERCENT:
      return basisPointsToField(value);
  }
}

function AssumptionInput(props: AssumptionInputProps): ReactNode {
  switch (props.unit) {
    case AssumptionUnit.MONEY:
      return (
        <MoneyField
          defaultValue={props.defaultValue}
          label={props.label}
          name={props.name}
          placeholder={props.placeholder}
        />
      );
    case AssumptionUnit.MONTHS:
      return (
        <NumberField
          defaultValue={props.defaultValue}
          label={props.label}
          name={props.name}
          placeholder={props.placeholder}
        />
      );
    case AssumptionUnit.PERCENT:
      return (
        <PercentField
          defaultValue={props.defaultValue}
          label={props.label}
          name={props.name}
          placeholder={props.placeholder}
        />
      );
  }
}

type AssumptionInputProps = {
  readonly defaultValue: string;
  readonly label: string;
  readonly name: string;
  readonly placeholder: string | undefined;
  readonly unit: AssumptionUnit;
};

type AssumptionField = {
  readonly label: string;
  readonly name: NumericAssumption;
  readonly unit: AssumptionUnit;
};

type NumericAssumption = Exclude<keyof AssumptionsRequest, 'cityPrices'>;

type SettingsPartProps = {
  readonly groupId: string;
  readonly onView: (view: SettingsView) => void;
  readonly view: SettingsView;
};

type AssumptionsDraft = { -readonly [Key in keyof AssumptionsRequest]: AssumptionsRequest[Key] };
