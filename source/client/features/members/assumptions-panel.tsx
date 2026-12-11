import type { ReactNode } from 'react';
import { useState } from 'react';
import type { AssumptionsRequest, SettingsView } from '#source/contract/api.ts';
import type { CityPrice } from '#source/contract/shared.ts';
import { saveAssumptions, settlePipeline } from '#source/client/api/groups.ts';
import { assumedLotText, copy, defaultPlaceholder } from '#source/client/copy.ts';
import { ButtonSize } from '#source/client/design-system/button.tsx';
import { DecimalField } from '#source/client/design-system/fields/decimal-field.tsx';
import { MoneyField } from '#source/client/design-system/fields/money-field.tsx';
import { NumberField } from '#source/client/design-system/fields/number-field.tsx';
import { TextField } from '#source/client/design-system/fields/text-field.tsx';
import { FigureList } from '#source/client/design-system/figure-list.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { FieldRow, Fieldset } from '#source/client/design-system/form-section.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { basisPointsToField, centsToField, parseCents } from '#source/client/format.ts';
import {
  formTexts,
  optionalBasisPoints,
  optionalCents,
  optionalWholeNumber,
} from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import { defaultAssumptions } from '#source/contract/shared.ts';

enum AssumptionUnit {
  MONEY = 'money',
  MONTHS = 'months',
  PERCENT = 'percent',
}

const assumptionFields: readonly AssumptionField[] = [
  { label: copy.targetReturn, name: 'targetReturnInBasisPoints', unit: AssumptionUnit.PERCENT },
  { label: copy.appraisalShare, name: 'appraisalShareInBasisPoints', unit: AssumptionUnit.PERCENT },
  { label: copy.monthsToSale, name: 'monthsToSale', unit: AssumptionUnit.MONTHS },
  {
    label: copy.assumedCommission,
    name: 'auctioneerCommissionInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  {
    label: copy.assumedTransferTax,
    name: 'propertyTransferTaxInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  { label: copy.assumedDeed, name: 'deedAndRegistrationInCents', unit: AssumptionUnit.MONEY },
  {
    label: copy.assumedLegalAdvisory,
    name: 'legalAdvisoryInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  { label: copy.assumedDocuments, name: 'documentsInCents', unit: AssumptionUnit.MONEY },
  {
    label: copy.assumedRenovationPerSquareMeter,
    name: 'renovationPerSquareMeterInCents',
    unit: AssumptionUnit.MONEY,
  },
  { label: copy.assumedRenovation, name: 'renovationInCents', unit: AssumptionUnit.MONEY },
  {
    label: copy.assumedCondominiumFee,
    name: 'condominiumFeePerMonthInCents',
    unit: AssumptionUnit.MONEY,
  },
  {
    label: copy.assumedPropertyTax,
    name: 'municipalPropertyTaxPerMonthInCents',
    unit: AssumptionUnit.MONEY,
  },
  { label: copy.assumedEviction, name: 'evictionInCents', unit: AssumptionUnit.MONEY },
  { label: copy.assumedEvictionFees, name: 'evictionFeesInCents', unit: AssumptionUnit.MONEY },
  { label: copy.assumedBrokerage, name: 'brokerageInBasisPoints', unit: AssumptionUnit.PERCENT },
  { label: copy.assumedIncomeTax, name: 'incomeTaxInBasisPoints', unit: AssumptionUnit.PERCENT },
];

export function AssumptionsPanel(props: SettingsPartProps): ReactNode {
  const saved = props.view.details.group.assumptions;
  const action = useViewAction<SettingsView>((view) => props.onView(view));
  const [isOpen, setIsOpen] = useState(props.isAsked === true);
  const submit = async (form: FormData): Promise<boolean> => {
    const request: AssumptionsRequest = { ...saved };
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
            doneText={copy.assumptionsSaved}
            isOpen={isOpen}
            isSaving={action.isSaving()}
            onOpenChange={setIsOpen}
            onSubmit={submit}
            problems={action.problems()}
            submitLabel={copy.save}
            title={copy.editAssumptions}
            triggerIcon={IconKind.PEN}
            triggerLabel={copy.editAssumptions}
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
            <Fieldset legend={copy.assumptionsCityPrices}>
              {[...saved.cityPrices, null].map((price) => (
                <FieldRow key={contentKey(price)}>
                  <TextField defaultValue={price?.city ?? ''} label={copy.city} name="pricedCity" />
                  <TextField
                    defaultValue={price?.state ?? ''}
                    label={copy.state}
                    name="pricedState"
                  />
                  <TextField
                    defaultValue={price?.neighborhood ?? ''}
                    label={copy.neighborhood}
                    name="pricedNeighborhood"
                  />
                  <MoneyField
                    defaultValue={centsToField(price?.pricePerSquareMeterInCents ?? null)}
                    label={copy.pricePerSquareMeter}
                    name="cityPricePerSquareMeter"
                  />
                </FieldRow>
              ))}
            </Fieldset>
          </FormDialog>
        ) : null
      }
      look={PanelStyle.PLAIN}
      title={copy.assumptions}
    >
      <Paragraph size={TextSize.SMALL}>{assumedLotText(props.view.assumedLotCount)}</Paragraph>
      <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
        {copy.assumptionsHelp}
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
        <DecimalField
          defaultValue={props.defaultValue}
          label={props.label}
          name={props.name}
          placeholder={props.placeholder}
        />
      );
  }
}

type AssumptionInputProps = {
  defaultValue: string;
  label: string;
  name: string;
  placeholder: string | undefined;
  unit: AssumptionUnit;
};

type AssumptionField = {
  label: string;
  name: NumericAssumption;
  unit: AssumptionUnit;
};

type NumericAssumption = Exclude<keyof AssumptionsRequest, 'cityPrices'>;

type SettingsPartProps = {
  groupId: string;
  isAsked?: boolean | undefined;
  onView: (view: SettingsView) => void;
  view: SettingsView;
};
