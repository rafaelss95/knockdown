import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import type { SelectOption } from '#source/client/design-system/select';
import type { ListingSuggestion } from '#source/domain/listing-reading';
import type { Lot } from '#source/domain/lot';
import type { LotLock } from '#source/domain/lot-edit';
import { lookUpPostalCode } from '#source/client/api/places';
import { copy } from '#source/client/copy';
import { Button, ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { DecimalField } from '#source/client/design-system/decimal-field';
import { FieldRow } from '#source/client/design-system/form-section';
import { ArrowRightIcon } from '#source/client/design-system/icon';
import { Alignment, Stack } from '#source/client/design-system/layout';
import { LinkField } from '#source/client/design-system/link-field';
import { MoneyField } from '#source/client/design-system/money-field';
import { NumberField } from '#source/client/design-system/number-field';
import { PostalCodeField } from '#source/client/design-system/postal-code-field';
import { SelectField } from '#source/client/design-system/select-field';
import { SuggestionField } from '#source/client/design-system/suggestion-field';
import { TextAreaField } from '#source/client/design-system/text-area-field';
import { TextField } from '#source/client/design-system/text-field';
import { enumValue } from '#source/client/enums';
import { ListingReadingPanel } from '#source/client/features/common/listing-reading-panel';
import { useCityNames, useNeighborhoodNames } from '#source/client/features/common/place-names';
import {
  cityOptions,
  kindOptions,
  saleTypeOptions,
} from '#source/client/features/common/select-options';
import { centsToField } from '#source/client/format';
import { useListingReading } from '#source/client/listing-reading';
import { screenCopy } from '#source/client/texts/screen-copy';
import { stateNameOf, suggestionSourceText } from '#source/client/texts/sentences';
import { SaleType } from '#source/domain/diligence';
import { textLimits, TextKind } from '#source/domain/field-limits';
import { ListingField } from '#source/domain/listing-reading';
import { PropertyKind } from '#source/domain/lot';
import { stateCodes } from '#source/domain/place';

const POSTAL_CODE_LENGTH = 8;
const FLOOR_DIGIT_COUNT = 2;
const emptyPlace: Place = { address: '', city: '', neighborhood: '', state: '' };
const placeParts = ['address', 'city', 'neighborhood', 'state'] as const;
const COUNT_DIGIT_COUNT = 2;
const emptySources: ReadingSources = {};

enum LotEntry {
  LINK = 'link',
  MANUAL = 'manual',
  READ = 'read',
}
const emptyFacts: LotFacts = {
  [ListingField.APPRAISAL]: '',
  [ListingField.BATHROOMS]: '',
  [ListingField.BEDROOMS]: '',
  [ListingField.DESCRIPTION]: '',
  [ListingField.FLOOR]: '',
  [ListingField.KIND]: PropertyKind.APARTMENT,
  [ListingField.PARKING]: '',
  [ListingField.PRICE]: '',
  [ListingField.PRIVATE_AREA]: '',
  [ListingField.RECORD_NUMBER]: '',
  [ListingField.SALE_TYPE]: SaleType.JUDICIAL,
  [ListingField.TOTAL_AREA]: '',
};
const stateOptions: readonly SelectOption[] = stateCodes
  .map((code) => ({ label: stateNameOf(code), value: code }))
  .toSorted((one, other) => one.label.localeCompare(other.label, 'pt-BR'));

function isLinkShown(entry: LotEntry): boolean {
  switch (entry) {
    case LotEntry.LINK:
    case LotEntry.READ:
      return true;
    case LotEntry.MANUAL:
      return false;
  }
}

function areFieldsHidden(entry: LotEntry): boolean {
  switch (entry) {
    case LotEntry.LINK:
      return true;
    case LotEntry.MANUAL:
    case LotEntry.READ:
      return false;
  }
}

function isApartmentKind(kind: string): boolean {
  return enumValue(Object.values(PropertyKind), kind) === PropertyKind.APARTMENT;
}

export function NewLotFields(props: NewLotFieldsProps): ReactNode {
  const saved = props.saved ?? null;
  const [place, setPlace] = useState<Place>(saved == null ? emptyPlace : placeOf(saved));
  const [facts, setFacts] = useState<LotFacts>(saved == null ? emptyFacts : factsOf(saved));
  const [sources, setSources] = useState<ReadingSources>(emptySources);
  const [entry, setEntry] = useState(saved == null ? LotEntry.LINK : LotEntry.READ);
  const lockedFields = props.lock?.fields ?? [];
  const lockOf = (field: ListingField): string | null =>
    lockedFields.includes(field) ? copy.lot.lockedByImport : null;
  const chooseEntry = (next: LotEntry): void => {
    setEntry(next);
    props.onLinkEntryChange?.(next === LotEntry.LINK);
  };
  const fillOne = (suggestion: ListingSuggestion): void => {
    const { field, value } = suggestion;
    if (lockedFields.includes(field)) {
      return;
    }
    switch (field) {
      case ListingField.ADDRESS:
      case ListingField.CITY:
      case ListingField.NEIGHBORHOOD:
        setPlace((current) => ({ ...current, [placePartOf(field)]: String(value) }));
        break;
      case ListingField.STATE:
        setPlace((current) => ({ ...current, state: String(value) }));
        break;
      case ListingField.APPRAISAL:
      case ListingField.PRICE:
      case ListingField.PRIVATE_AREA:
      case ListingField.TOTAL_AREA:
        setFacts((current) => ({ ...current, [field]: centsToField(Number(value)) }));
        break;
      case ListingField.BATHROOMS:
      case ListingField.BEDROOMS:
      case ListingField.DESCRIPTION:
      case ListingField.FLOOR:
      case ListingField.KIND:
      case ListingField.PARKING:
      case ListingField.RECORD_NUMBER:
      case ListingField.SALE_TYPE:
        setFacts((current) => ({ ...current, [field]: String(value) }));
        break;
    }
  };
  const fill = (suggestions: readonly ListingSuggestion[], isFromText: boolean): void => {
    if (suggestions.length === 0) {
      return;
    }
    const origin = isFromText
      ? screenCopy.reading.textSourceName
      : screenCopy.reading.linkSourceName;
    const quotes: Partial<Record<ListingField, string>> = {};
    for (const suggestion of suggestions) {
      quotes[suggestion.field] = suggestionSourceText(origin, suggestion.quote);
      fillOne(suggestion);
    }
    setSources((current) => ({ ...current, ...quotes }));
    chooseEntry(LotEntry.READ);
  };
  const reading = useListingReading(props.groupId, fill);
  const [isLooking, setIsLooking] = useState(false);
  const [filledParts, setFilledParts] = useState<readonly PlacePart[]>([]);
  const hintOf = (field: ListingField, hint?: string): string | undefined => sources[field] ?? hint;
  const forget = (fields: readonly ListingField[]): void => {
    setSources((current) =>
      Object.fromEntries(Object.entries(current).filter(([key]) => enumValue(fields, key) == null)),
    );
  };
  const factOf =
    (field: ListingField) =>
    (value: string): void => {
      forget([field]);
      setFacts((current) => ({ ...current, [field]: value }));
    };
  const asked = useRef('');
  const choosePostalCode = (typed: string): void => {
    const digits = typed.replaceAll(/\D/gu, '');
    if (digits === asked.current) {
      return;
    }
    asked.current = digits;
    setFilledParts([]);
    if (digits.length !== POSTAL_CODE_LENGTH) {
      setIsLooking(false);
      return;
    }
    setIsLooking(true);
    void lookUpPostalCode(digits).then((address) => {
      if (asked.current !== digits) {
        return;
      }
      setIsLooking(false);
      if (address == null) {
        return;
      }
      const next: Place = {
        address: address.street,
        city: address.city,
        neighborhood: address.neighborhood,
        state: address.state,
      };
      forget([
        ListingField.ADDRESS,
        ListingField.CITY,
        ListingField.NEIGHBORHOOD,
        ListingField.STATE,
      ]);
      setPlace(next);
      setFilledParts(placeParts.filter((part) => next[part].length > 0));
    });
  };
  const change =
    (key: PlacePart) =>
    (value: string): void => {
      forget(
        key === 'state'
          ? [ListingField.STATE, ListingField.CITY, ListingField.NEIGHBORHOOD]
          : [placeFieldOf(key)],
      );
      setPlace((current) =>
        key === 'state'
          ? { ...current, city: '', neighborhood: '', state: value }
          : { ...current, [key]: value },
      );
    };
  const disabledReasonOf = (part: PlacePart): string | null => {
    const lock = lockOf(part === 'state' ? ListingField.STATE : placeFieldOf(part));
    if (lock != null) {
      return lock;
    }
    return filledParts.includes(part) ? screenCopy.address.filledByPostalCode : null;
  };
  const cityNames = useCityNames(place.state);
  const neighborhoodNames = useNeighborhoodNames(props.groupId, place.state, place.city);
  return (
    <>
      {isLinkShown(entry) ? (
        <>
          <LinkField
            defaultValue={saved?.link}
            disabledReason={props.lock?.isLinkLocked === true ? copy.lot.lockedByImport : null}
            hint={copy.lot.linkHint}
            label={copy.lot.link}
            maximumLength={textLimits[TextKind.LINK].maximumLength}
            name="link"
            onChange={(link) => {
              reading.readLink(link);
            }}
          />
          <ListingReadingPanel reading={reading} />
        </>
      ) : null}
      {areFieldsHidden(entry) ? (
        <Stack align={Alignment.START}>
          <Button
            look={ButtonLook.TEXT}
            onClick={() => {
              chooseEntry(LotEntry.MANUAL);
            }}
            size={ButtonSize.SMALL}
            trailingIcon={ArrowRightIcon}
          >
            {copy.import.manualEntry}
          </Button>
        </Stack>
      ) : (
        <LotDetailFields
          change={change}
          choosePostalCode={choosePostalCode}
          cityNames={cityNames}
          disabledReasonOf={disabledReasonOf}
          factOf={factOf}
          facts={facts}
          hintOf={hintOf}
          isLooking={isLooking}
          lockOf={lockOf}
          neighborhoodNames={neighborhoodNames}
          place={place}
        />
      )}
    </>
  );
}

function LotDetailFields(props: LotDetailFieldsProps): ReactNode {
  return (
    <>
      <FieldRow>
        <PostalCodeField
          autoComplete="postal-code"
          hint={
            props.isLooking
              ? screenCopy.address.postalCodeLooking
              : screenCopy.address.postalCodeHint
          }
          label={screenCopy.address.postalCode}
          name="postalCode"
          onChange={(typed) => {
            props.choosePostalCode(typed);
          }}
        />
        <TextField
          disabledReason={props.disabledReasonOf('address')}
          hint={props.hintOf(ListingField.ADDRESS)}
          isRequired
          label={screenCopy.address.street}
          maximumLength={textLimits[TextKind.LINE].maximumLength}
          name="address"
          onChange={props.change('address')}
          value={props.place.address}
        />
      </FieldRow>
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
        <SuggestionField
          disabledReason={props.disabledReasonOf('neighborhood')}
          hint={props.hintOf(ListingField.NEIGHBORHOOD)}
          label={screenCopy.address.neighborhood}
          maximumLength={textLimits[TextKind.LINE].maximumLength}
          name="neighborhood"
          onChange={props.change('neighborhood')}
          suggestions={props.neighborhoodNames}
          suggestionsLabel={screenCopy.address.neighborhoodSuggestions}
          value={props.place.neighborhood}
        />
      </FieldRow>
      <FieldRow>
        <SelectField
          disabledReason={props.disabledReasonOf('state')}
          hint={props.hintOf(ListingField.STATE)}
          label={screenCopy.address.state}
          name="state"
          onChange={props.change('state')}
          options={stateOptions}
          value={props.place.state}
        />
        {props.cityNames.length > 0 ? (
          <SelectField
            disabledReason={props.disabledReasonOf('city')}
            hint={props.hintOf(ListingField.CITY)}
            label={screenCopy.address.city}
            name="city"
            onChange={props.change('city')}
            options={cityOptions(props.cityNames, props.place.city)}
            value={props.place.city}
          />
        ) : (
          <TextField
            disabledReason={
              props.place.state.length === 0
                ? screenCopy.address.chooseStateFirst
                : props.disabledReasonOf('city')
            }
            label={screenCopy.address.city}
            maximumLength={textLimits[TextKind.LINE].maximumLength}
            name="city"
            onChange={props.change('city')}
            value={props.place.city}
          />
        )}
      </FieldRow>
      <FieldRow>
        <SelectField
          disabledReason={props.lockOf(ListingField.KIND)}
          hint={props.hintOf(ListingField.KIND)}
          label={screenCopy.property.kind}
          name="kind"
          onChange={props.factOf(ListingField.KIND)}
          options={kindOptions}
          value={props.facts[ListingField.KIND]}
        />
        <SelectField
          disabledReason={props.lockOf(ListingField.SALE_TYPE)}
          hint={props.hintOf(ListingField.SALE_TYPE)}
          label={screenCopy.saleTerms.type}
          name="saleType"
          onChange={props.factOf(ListingField.SALE_TYPE)}
          options={saleTypeOptions}
          value={props.facts[ListingField.SALE_TYPE]}
        />
      </FieldRow>
      <FieldRow>
        <DecimalField
          disabledReason={props.lockOf(ListingField.PRIVATE_AREA)}
          hint={props.hintOf(ListingField.PRIVATE_AREA, screenCopy.property.areaHint)}
          label={screenCopy.property.privateArea}
          name="privateArea"
          onChange={props.factOf(ListingField.PRIVATE_AREA)}
          value={props.facts[ListingField.PRIVATE_AREA]}
        />
        <DecimalField
          disabledReason={props.lockOf(ListingField.TOTAL_AREA)}
          hint={props.hintOf(ListingField.TOTAL_AREA, screenCopy.property.areaHint)}
          label={screenCopy.property.totalArea}
          name="totalArea"
          onChange={props.factOf(ListingField.TOTAL_AREA)}
          value={props.facts[ListingField.TOTAL_AREA]}
        />
      </FieldRow>
      <FieldRow>
        <NumberField
          disabledReason={props.lockOf(ListingField.BEDROOMS)}
          hint={props.hintOf(ListingField.BEDROOMS, screenCopy.property.countHint)}
          label={screenCopy.filter.bedrooms}
          maximumLength={COUNT_DIGIT_COUNT}
          name="bedrooms"
          onChange={props.factOf(ListingField.BEDROOMS)}
          value={props.facts[ListingField.BEDROOMS]}
        />
        <NumberField
          disabledReason={props.lockOf(ListingField.BATHROOMS)}
          hint={props.hintOf(ListingField.BATHROOMS, screenCopy.property.countHint)}
          label={screenCopy.filter.bathrooms}
          maximumLength={COUNT_DIGIT_COUNT}
          name="bathrooms"
          onChange={props.factOf(ListingField.BATHROOMS)}
          value={props.facts[ListingField.BATHROOMS]}
        />
        <NumberField
          disabledReason={props.lockOf(ListingField.PARKING)}
          hint={props.hintOf(ListingField.PARKING, screenCopy.property.countHint)}
          label={screenCopy.property.garage}
          maximumLength={COUNT_DIGIT_COUNT}
          name="parking"
          onChange={props.factOf(ListingField.PARKING)}
          value={props.facts[ListingField.PARKING]}
        />
        {isApartmentKind(props.facts[ListingField.KIND]) ? (
          <NumberField
            disabledReason={props.lockOf(ListingField.FLOOR)}
            hint={props.hintOf(ListingField.FLOOR, screenCopy.property.floorHint)}
            label={screenCopy.property.floor}
            maximumLength={FLOOR_DIGIT_COUNT}
            name="floorNumber"
            onChange={props.factOf(ListingField.FLOOR)}
            value={props.facts[ListingField.FLOOR]}
          />
        ) : null}
      </FieldRow>
      <FieldRow>
        <MoneyField
          disabledReason={props.lockOf(ListingField.PRICE)}
          hint={props.hintOf(ListingField.PRICE, copy.common.moneyHint)}
          label={screenCopy.auction.firstStagePrice}
          name="price"
          onChange={props.factOf(ListingField.PRICE)}
          value={props.facts[ListingField.PRICE]}
        />
        <MoneyField
          disabledReason={props.lockOf(ListingField.APPRAISAL)}
          hint={props.hintOf(ListingField.APPRAISAL, copy.common.moneyHint)}
          label={copy.lot.appraisal}
          name="appraisal"
          onChange={props.factOf(ListingField.APPRAISAL)}
          value={props.facts[ListingField.APPRAISAL]}
        />
      </FieldRow>
      <TextField
        disabledReason={props.lockOf(ListingField.RECORD_NUMBER)}
        hint={props.hintOf(ListingField.RECORD_NUMBER)}
        label={screenCopy.reading.recordNumberLabel}
        maximumLength={textLimits[TextKind.CODE].maximumLength}
        name="recordNumber"
        onChange={props.factOf(ListingField.RECORD_NUMBER)}
        value={props.facts[ListingField.RECORD_NUMBER]}
      />
      <TextAreaField
        disabledReason={props.lockOf(ListingField.DESCRIPTION)}
        hint={props.hintOf(ListingField.DESCRIPTION)}
        label={copy.common.description}
        maximumLength={textLimits[TextKind.DESCRIPTION].maximumLength}
        name="description"
        onChange={props.factOf(ListingField.DESCRIPTION)}
        value={props.facts[ListingField.DESCRIPTION]}
      />
    </>
  );
}

function placeOf(lot: Lot): Place {
  return {
    address: lot.address,
    city: lot.city ?? '',
    neighborhood: lot.neighborhood,
    state: lot.state,
  };
}

function factsOf(lot: Lot): LotFacts {
  return {
    [ListingField.APPRAISAL]: optionalField(lot.appraisalValueInCents),
    [ListingField.BATHROOMS]: countField(lot.bathroomCount),
    [ListingField.BEDROOMS]: countField(lot.bedroomCount),
    [ListingField.DESCRIPTION]: lot.description,
    [ListingField.FLOOR]: countField(lot.floorNumber),
    [ListingField.KIND]: lot.kind,
    [ListingField.PARKING]: countField(lot.parkingSpaceCount),
    [ListingField.PRICE]: optionalField(lot.priceInCents),
    [ListingField.PRIVATE_AREA]: optionalField(lot.privateAreaInSquareDecimeters),
    [ListingField.RECORD_NUMBER]: lot.recordNumber,
    [ListingField.SALE_TYPE]: lot.saleType ?? '',
    [ListingField.TOTAL_AREA]: optionalField(lot.totalAreaInSquareDecimeters),
  };
}

function optionalField(hundredths: number | null): string {
  return hundredths == null ? '' : centsToField(hundredths);
}

function countField(count: number | null): string {
  return count == null ? '' : String(count);
}

function placePartOf(field: PlaceField): PlacePart {
  switch (field) {
    case ListingField.ADDRESS:
      return 'address';
    case ListingField.CITY:
      return 'city';
    case ListingField.NEIGHBORHOOD:
      return 'neighborhood';
  }
}

function placeFieldOf(part: Exclude<PlacePart, 'state'>): PlaceField {
  switch (part) {
    case 'address':
      return ListingField.ADDRESS;
    case 'city':
      return ListingField.CITY;
    case 'neighborhood':
      return ListingField.NEIGHBORHOOD;
  }
}

type LotFacts = Readonly<Record<FactField, string>>;

type FactField = Exclude<
  ListingField,
  ListingField.ADDRESS | ListingField.CITY | ListingField.NEIGHBORHOOD | ListingField.STATE
>;

type PlaceField = ListingField.ADDRESS | ListingField.CITY | ListingField.NEIGHBORHOOD;

type LotDetailFieldsProps = {
  change: (key: PlacePart) => (value: string) => void;
  choosePostalCode: (typed: string) => void;
  cityNames: readonly string[];
  disabledReasonOf: (part: PlacePart) => string | null;
  factOf: (field: ListingField) => (value: string) => void;
  facts: LotFacts;
  hintOf: (field: ListingField, hint?: string) => string | undefined;
  isLooking: boolean;
  lockOf: (field: ListingField) => string | null;
  neighborhoodNames: readonly string[];
  place: Place;
};

type ReadingSources = Partial<Record<ListingField, string>>;

type NewLotFieldsProps = {
  groupId: string;
  lock?: LotLock | undefined;
  onLinkEntryChange?: ((isLinkEntry: boolean) => void) | undefined;
  saved?: Lot | null | undefined;
};

type Place = { address: string; city: string; neighborhood: string; state: string };

type PlacePart = keyof Place;
