import type { ReactNode } from 'react';
import type { SelectOption } from '#source/client/design-system/select';
import type { LotFieldEntry } from '#source/client/features/common/lot-field-entry';
import { copy } from '#source/client/copy';
import { DecimalField } from '#source/client/design-system/decimal-field';
import { FieldRow } from '#source/client/design-system/form-section';
import { MoneyField } from '#source/client/design-system/money-field';
import { NumberField } from '#source/client/design-system/number-field';
import { PostalCodeField } from '#source/client/design-system/postal-code-field';
import { SelectField } from '#source/client/design-system/select-field';
import { SuggestionField } from '#source/client/design-system/suggestion-field';
import { TextAreaField } from '#source/client/design-system/text-area-field';
import { TextField } from '#source/client/design-system/text-field';
import { enumValue } from '#source/client/enums';
import {
  cityOptions,
  kindOptions,
  saleTypeOptions,
} from '#source/client/features/common/select-options';
import { screenCopy } from '#source/client/texts/screen-copy';
import { stateNameOf } from '#source/client/texts/sentences';
import { textLimits, TextKind } from '#source/domain/field-limits';
import { ListingField } from '#source/domain/listing-reading';
import { FLOOR_DIGIT_COUNT, PropertyKind } from '#source/domain/lot';
import { stateCodes } from '#source/domain/place';

const COUNT_DIGIT_COUNT = 2;
const stateOptions: ReadonlyArray<SelectOption> = stateCodes
  .map((code) => ({ label: stateNameOf(code), value: code }))
  .toSorted((one, other) => one.label.localeCompare(other.label, 'pt-BR'));

export function LotDetailFields({ entry }: LotDetailFieldsProps): ReactNode {
  return (
    <>
      <StreetFields entry={entry} />
      <PlaceFields entry={entry} />
      <KindFields entry={entry} />
      <AreaFields entry={entry} />
      <CountFields entry={entry} />
      <PriceFields entry={entry} />
      <RecordFields entry={entry} />
    </>
  );
}

function StreetFields({ entry }: LotDetailFieldsProps): ReactNode {
  return (
    <FieldRow>
      <PostalCodeField
        autoComplete="postal-code"
        hint={
          entry.isLooking ? screenCopy.address.postalCodeLooking : screenCopy.address.postalCodeHint
        }
        label={screenCopy.address.postalCode}
        name="postalCode"
        onChange={(typed) => {
          entry.choosePostalCode(typed);
        }}
      />
      <TextField
        disabledReason={entry.disabledReasonOf('address')}
        hint={entry.hintOf(ListingField.ADDRESS)}
        isRequired
        label={screenCopy.address.street}
        maximumLength={textLimits[TextKind.LINE].maximumLength}
        name="address"
        onChange={entry.change('address')}
        value={entry.place.address}
      />
    </FieldRow>
  );
}

function PlaceFields({ entry }: LotDetailFieldsProps): ReactNode {
  return (
    <>
      <FieldRow>
        <NumberField
          hint={screenCopy.address.numberHint}
          label={screenCopy.address.number}
          name="number"
        />
        <TextField
          label={screenCopy.address.complement}
          maximumLength={textLimits[TextKind.LINE].maximumLength}
          name="complement"
        />
        <NeighborhoodField entry={entry} />
      </FieldRow>
      <FieldRow>
        <SelectField
          disabledReason={entry.disabledReasonOf('state')}
          hint={entry.hintOf(ListingField.STATE)}
          label={screenCopy.address.state}
          name="state"
          onChange={entry.change('state')}
          options={stateOptions}
          value={entry.place.state}
        />
        <CityField entry={entry} />
      </FieldRow>
    </>
  );
}

function NeighborhoodField({ entry }: LotDetailFieldsProps): ReactNode {
  return (
    <SuggestionField
      disabledReason={entry.disabledReasonOf('neighborhood')}
      hint={entry.hintOf(ListingField.NEIGHBORHOOD)}
      label={screenCopy.address.neighborhood}
      maximumLength={textLimits[TextKind.LINE].maximumLength}
      name="neighborhood"
      onChange={entry.change('neighborhood')}
      suggestions={entry.neighborhoodNames}
      suggestionsLabel={screenCopy.address.neighborhoodSuggestions}
      value={entry.place.neighborhood}
    />
  );
}

function CityField({ entry }: LotDetailFieldsProps): ReactNode {
  if (entry.cityNames.length > 0) {
    return (
      <SelectField
        disabledReason={entry.disabledReasonOf('city')}
        hint={entry.hintOf(ListingField.CITY)}
        label={screenCopy.address.city}
        name="city"
        onChange={entry.change('city')}
        options={cityOptions(entry.cityNames, entry.place.city)}
        value={entry.place.city}
      />
    );
  }
  return (
    <TextField
      disabledReason={
        entry.place.state.length === 0
          ? screenCopy.address.chooseStateFirst
          : entry.disabledReasonOf('city')
      }
      label={screenCopy.address.city}
      maximumLength={textLimits[TextKind.LINE].maximumLength}
      name="city"
      onChange={entry.change('city')}
      value={entry.place.city}
    />
  );
}

function KindFields({ entry }: LotDetailFieldsProps): ReactNode {
  return (
    <FieldRow>
      <SelectField
        disabledReason={entry.lockOf(ListingField.KIND)}
        hint={entry.hintOf(ListingField.KIND)}
        label={screenCopy.property.kind}
        name="kind"
        onChange={entry.factOf(ListingField.KIND)}
        options={kindOptions}
        value={entry.facts[ListingField.KIND]}
      />
      <SelectField
        disabledReason={entry.lockOf(ListingField.SALE_TYPE)}
        hint={entry.hintOf(ListingField.SALE_TYPE)}
        label={screenCopy.saleTerms.type}
        name="saleType"
        onChange={entry.factOf(ListingField.SALE_TYPE)}
        options={saleTypeOptions}
        value={entry.facts[ListingField.SALE_TYPE]}
      />
    </FieldRow>
  );
}

function AreaFields({ entry }: LotDetailFieldsProps): ReactNode {
  return (
    <FieldRow>
      <DecimalField
        disabledReason={entry.lockOf(ListingField.PRIVATE_AREA)}
        hint={entry.hintOf(ListingField.PRIVATE_AREA, screenCopy.property.areaHint)}
        label={screenCopy.property.privateArea}
        name="privateArea"
        onChange={entry.factOf(ListingField.PRIVATE_AREA)}
        value={entry.facts[ListingField.PRIVATE_AREA]}
      />
      <DecimalField
        disabledReason={entry.lockOf(ListingField.TOTAL_AREA)}
        hint={entry.hintOf(ListingField.TOTAL_AREA, screenCopy.property.areaHint)}
        label={screenCopy.property.totalArea}
        name="totalArea"
        onChange={entry.factOf(ListingField.TOTAL_AREA)}
        value={entry.facts[ListingField.TOTAL_AREA]}
      />
    </FieldRow>
  );
}

function CountFields({ entry }: LotDetailFieldsProps): ReactNode {
  return (
    <FieldRow>
      <NumberField
        disabledReason={entry.lockOf(ListingField.BEDROOMS)}
        hint={entry.hintOf(ListingField.BEDROOMS, screenCopy.property.countHint)}
        label={screenCopy.filter.bedrooms}
        maximumLength={COUNT_DIGIT_COUNT}
        name="bedrooms"
        onChange={entry.factOf(ListingField.BEDROOMS)}
        value={entry.facts[ListingField.BEDROOMS]}
      />
      <NumberField
        disabledReason={entry.lockOf(ListingField.BATHROOMS)}
        hint={entry.hintOf(ListingField.BATHROOMS, screenCopy.property.countHint)}
        label={screenCopy.filter.bathrooms}
        maximumLength={COUNT_DIGIT_COUNT}
        name="bathrooms"
        onChange={entry.factOf(ListingField.BATHROOMS)}
        value={entry.facts[ListingField.BATHROOMS]}
      />
      <NumberField
        disabledReason={entry.lockOf(ListingField.PARKING)}
        hint={entry.hintOf(ListingField.PARKING, screenCopy.property.countHint)}
        label={screenCopy.property.garage}
        maximumLength={COUNT_DIGIT_COUNT}
        name="parking"
        onChange={entry.factOf(ListingField.PARKING)}
        value={entry.facts[ListingField.PARKING]}
      />
      {isApartmentKind(entry.facts[ListingField.KIND]) ? (
        <NumberField
          disabledReason={entry.lockOf(ListingField.FLOOR)}
          hint={entry.hintOf(ListingField.FLOOR, screenCopy.property.floorHint)}
          label={screenCopy.property.floor}
          maximumLength={FLOOR_DIGIT_COUNT}
          name="floorNumber"
          onChange={entry.factOf(ListingField.FLOOR)}
          value={entry.facts[ListingField.FLOOR]}
        />
      ) : null}
    </FieldRow>
  );
}

function PriceFields({ entry }: LotDetailFieldsProps): ReactNode {
  return (
    <FieldRow>
      <MoneyField
        disabledReason={entry.lockOf(ListingField.PRICE)}
        hint={entry.hintOf(ListingField.PRICE, copy.common.moneyHint)}
        label={screenCopy.auction.firstStagePrice}
        name="price"
        onChange={entry.factOf(ListingField.PRICE)}
        value={entry.facts[ListingField.PRICE]}
      />
      <MoneyField
        disabledReason={entry.lockOf(ListingField.APPRAISAL)}
        hint={entry.hintOf(ListingField.APPRAISAL, copy.common.moneyHint)}
        label={copy.lot.appraisal}
        name="appraisal"
        onChange={entry.factOf(ListingField.APPRAISAL)}
        value={entry.facts[ListingField.APPRAISAL]}
      />
    </FieldRow>
  );
}

function RecordFields({ entry }: LotDetailFieldsProps): ReactNode {
  return (
    <>
      <TextField
        disabledReason={entry.lockOf(ListingField.RECORD_NUMBER)}
        hint={entry.hintOf(ListingField.RECORD_NUMBER)}
        label={screenCopy.reading.recordNumberLabel}
        maximumLength={textLimits[TextKind.CODE].maximumLength}
        name="recordNumber"
        onChange={entry.factOf(ListingField.RECORD_NUMBER)}
        value={entry.facts[ListingField.RECORD_NUMBER]}
      />
      <TextAreaField
        disabledReason={entry.lockOf(ListingField.DESCRIPTION)}
        hint={entry.hintOf(ListingField.DESCRIPTION)}
        label={copy.common.description}
        maximumLength={textLimits[TextKind.DESCRIPTION].maximumLength}
        name="description"
        onChange={entry.factOf(ListingField.DESCRIPTION)}
        value={entry.facts[ListingField.DESCRIPTION]}
      />
    </>
  );
}

function isApartmentKind(kind: string): boolean {
  return enumValue(Object.values(PropertyKind), kind) === PropertyKind.APARTMENT;
}

type LotDetailFieldsProps = { entry: LotFieldEntry };
