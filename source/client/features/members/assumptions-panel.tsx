import type { ReactNode } from 'react';
import type { SettingsPartProps } from '#source/client/features/members/members-panel';
import type { AssumptionsRequest, SettingsView } from '#source/contract/api';
import type { CityPrice } from '#source/contract/shared';
import { saveAssumptions, settleFunnel } from '#source/client/api/groups';
import { copy } from '#source/client/copy';
import { ButtonSize } from '#source/client/design-system/button';
import { FigureList } from '#source/client/design-system/figure-list';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { FieldRow, Fieldset } from '#source/client/design-system/form-section';
import { PenIcon } from '#source/client/design-system/icon';
import { MoneyField } from '#source/client/design-system/money-field';
import { NumberField } from '#source/client/design-system/number-field';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { PercentField } from '#source/client/design-system/percent-field';
import { TextField } from '#source/client/design-system/text-field';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { useViewAction } from '#source/client/features/common/view-action';
import { AdminAction } from '#source/client/features/members/admin-action';
import { basisPointsToField, centsToField, countToField, parseCents } from '#source/client/format';
import {
  formTexts,
  optionalBasisPoints,
  optionalCents,
  optionalWholeNumber,
} from '#source/client/forms';
import { contentKey } from '#source/client/keys';
import { screenCopy } from '#source/client/texts/screen-copy';
import { assumedLotText, defaultPlaceholder } from '#source/client/texts/sentences';
import { defaultAssumptions } from '#source/contract/shared';
import { textLimits, TextKind } from '#source/domain/field-limits';

enum AssumptionUnit {
  MONEY = 'money',
  MONTHS = 'months',
  PERCENT = 'percent',
}

const assumptionFields: ReadonlyArray<AssumptionField> = [
  {
    label: screenCopy.verdict.targetReturn,
    name: 'targetReturnInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  {
    label: copy.lot.appraisalShare,
    name: 'appraisalShareInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  { label: screenCopy.scenario.monthsToSale, name: 'monthsToSale', unit: AssumptionUnit.MONTHS },
  {
    label: screenCopy.assumption.commission,
    name: 'auctioneerCommissionInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  {
    label: screenCopy.assumption.transferTax,
    name: 'propertyTransferTaxInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  {
    label: screenCopy.assumption.deed,
    name: 'deedAndRegistrationInCents',
    unit: AssumptionUnit.MONEY,
  },
  {
    label: screenCopy.assumption.legalAdvisory,
    name: 'legalAdvisoryInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  { label: screenCopy.assumption.documents, name: 'documentsInCents', unit: AssumptionUnit.MONEY },
  {
    label: screenCopy.assumption.renovationPerSquareMeter,
    name: 'renovationPerSquareMeterInCents',
    unit: AssumptionUnit.MONEY,
  },
  {
    label: screenCopy.assumption.renovation,
    name: 'renovationInCents',
    unit: AssumptionUnit.MONEY,
  },
  {
    label: screenCopy.assumption.condominiumFee,
    name: 'condominiumFeePerMonthInCents',
    unit: AssumptionUnit.MONEY,
  },
  {
    label: screenCopy.assumption.propertyTax,
    name: 'municipalPropertyTaxPerMonthInCents',
    unit: AssumptionUnit.MONEY,
  },
  { label: screenCopy.assumption.eviction, name: 'evictionInCents', unit: AssumptionUnit.MONEY },
  {
    label: screenCopy.assumption.evictionFees,
    name: 'evictionFeesInCents',
    unit: AssumptionUnit.MONEY,
  },
  {
    label: screenCopy.assumption.brokerage,
    name: 'brokerageInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  {
    label: screenCopy.assumption.incomeTax,
    name: 'incomeTaxInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
];

export function AssumptionsPanel(props: SettingsPartProps): ReactNode {
  const saved = props.view.details.group.assumptions;
  return (
    <Panel
      action={
        props.view.isAdmin ? (
          <AssumptionsForm groupId={props.groupId} onView={props.onView} view={props.view} />
        ) : null
      }
      look={PanelLook.PLAIN}
      title={screenCopy.assumption.title}
    >
      <Paragraph size={TextSize.SMALL}>{assumedLotText(props.view.assumedLotCount)}</Paragraph>
      <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
        {screenCopy.assumption.help}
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
      return countToField(value);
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

function AssumptionFields({ saved }: AssumptionFieldsProps): ReactNode {
  return (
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
  );
}

function CityPriceFields({ cityPrices }: CityPriceFieldsProps): ReactNode {
  return (
    <Fieldset legend={screenCopy.assumption.cityPrices}>
      {[...cityPrices, null].map((price) => (
        <FieldRow key={contentKey(price)}>
          <TextField
            defaultValue={price?.city ?? ''}
            label={screenCopy.address.city}
            maximumLength={textLimits[TextKind.LINE].maximumLength}
            name="pricedCity"
          />
          <TextField
            defaultValue={price?.state ?? ''}
            label={screenCopy.address.state}
            maximumLength={textLimits[TextKind.STATE].maximumLength}
            name="pricedState"
          />
          <TextField
            defaultValue={price?.neighborhood ?? ''}
            label={screenCopy.address.neighborhood}
            maximumLength={textLimits[TextKind.LINE].maximumLength}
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
  );
}

function AssumptionsForm(props: SettingsPartProps): ReactNode {
  const saved = props.view.details.group.assumptions;
  const action = useViewAction<SettingsView>(props.onView);
  const submit = async (form: FormData): Promise<boolean> => {
    const values: AssumptionsRequest = { ...saved };
    for (const field of assumptionFields) {
      values[field.name] = typedAssumption(form, field);
    }
    const request: AssumptionsRequest = { ...values, cityPrices: typedCityPrices(form) };
    const isSaved = await action.run(() => saveAssumptions(props.groupId, request));
    if (isSaved) {
      await settleFunnel(props.groupId);
    }
    return isSaved;
  };
  return (
    <FormDialog
      doneText={screenCopy.assumption.saved}
      isSaving={action.isSaving()}
      onSubmit={submit}
      problems={action.problems()}
      route={AdminAction.ASSUMPTIONS}
      title={screenCopy.assumption.edit}
      triggerIcon={PenIcon}
      triggerLabel={screenCopy.assumption.edit}
      triggerSize={ButtonSize.SMALL}
    >
      <AssumptionFields saved={saved} />
      <CityPriceFields cityPrices={saved.cityPrices} />
    </FormDialog>
  );
}

type AssumptionInputProps = {
  defaultValue: string;
  label: string;
  name: string;
  placeholder: string | undefined;
  unit: AssumptionUnit;
};

type AssumptionField = { label: string; name: NumericAssumption; unit: AssumptionUnit };

type NumericAssumption = Exclude<keyof AssumptionsRequest, 'cityPrices'>;

type AssumptionFieldsProps = { saved: AssumptionsRequest };

type CityPriceFieldsProps = { cityPrices: ReadonlyArray<CityPrice> };
