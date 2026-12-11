import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import type { SelectOption } from '#source/client/design-system/select';
import type { NewLotRequest } from '#source/contract/api';
import type { ListingSuggestion } from '#source/domain/listing-reading';
import type { Lot } from '#source/domain/lot';
import { createLot } from '#source/client/api/groups';
import { lookUpPostalCode } from '#source/client/api/places';
import { problemsOf } from '#source/client/api/transport';
import {
  addressWithPostalCode,
  copy,
  propertyKindLabel,
  saleTypeLabel,
  stateNameOf,
  suggestionSourceText,
} from '#source/client/copy';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { DecimalField } from '#source/client/design-system/decimal-field';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { FieldRow } from '#source/client/design-system/form-section';
import { ArrowRightIcon, PlusIcon } from '#source/client/design-system/icon';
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
import { centsToField } from '#source/client/format';
import { FormError, formText, optionalCents, optionalWholeNumber } from '#source/client/forms';
import { useListingReading } from '#source/client/listing-reading';
import { lotPath } from '#source/client/paths';
import { SaleType } from '#source/domain/diligence';
import { ListingField } from '#source/domain/listing-reading';
import { PropertyKind } from '#source/domain/lot';
import { isLinkLocked, lockedLotFields } from '#source/domain/lot-edit';
import { stateCodes } from '#source/domain/place';

const STATE_CODE_LENGTH = 2;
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
const stateOptions: readonly SelectOption[] = stateCodes()
  .map((code) => ({ label: stateNameOf(code), value: code }))
  .toSorted((one, other) => one.label.localeCompare(other.label, 'pt-BR'));
const LINK_MISSING = 'link-missing';
const LINK_UNREAD = 'link-unread';
const POSTAL_CODE_LENGTH = 8;
const POSTAL_CODE_PREFIX_LENGTH = 5;
const kindOptions = Object.values(PropertyKind).map((kind) => ({
  label: propertyKindLabel(kind),
  value: kind,
}));
const saleTypeOptions = Object.values(SaleType).map((saleType) => ({
  label: saleTypeLabel(saleType),
  value: saleType,
}));

export function NewLotForm(props: NewLotFormProps): ReactNode {
  const navigate = useNavigate();
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLinkEntry, setIsLinkEntry] = useState(true);
  const submit = async (form: FormData): Promise<boolean> => {
    if (isLinkEntry) {
      setProblems(linkEntryProblems(form));
      return false;
    }
    setIsSaving(true);
    try {
      const created = await createLot(props.groupId, newLotFrom(form));
      void navigate(lotPath(created.opportunity.id));
      return true;
    } catch (error) {
      setProblems(problemsOf(error));
      return false;
    } finally {
      setIsSaving(false);
    }
  };
  return (
    <FormDialog
      description={copy.addOpportunityHelp}
      doneText={copy.opportunityAdded}
      isSaving={isSaving}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          setIsLinkEntry(true);
          setProblems([]);
        }
      }}
      onSubmit={submit}
      problems={problems}
      route="new-lot"
      submitLabel={copy.save}
      title={copy.addOpportunity}
      triggerIcon={PlusIcon}
      triggerLabel={copy.addOpportunity}
      triggerSize={props.triggerSize}
      triggerTone={props.triggerTone}
    >
      <NewLotFields groupId={props.groupId} onLinkEntryChange={setIsLinkEntry} />
    </FormDialog>
  );
}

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
  switch (kind) {
    case PropertyKind.APARTMENT:
      return true;
  }
  return false;
}

export function NewLotFields(props: NewLotFieldsProps): ReactNode {
  const saved = props.saved ?? null;
  const [place, setPlace] = useState<Place>(saved == null ? emptyPlace : placeOf(saved));
  const [facts, setFacts] = useState<LotFacts>(saved == null ? emptyFacts : factsOf(saved));
  const [sources, setSources] = useState<ReadingSources>(emptySources);
  const [entry, setEntry] = useState(saved == null ? LotEntry.LINK : LotEntry.READ);
  const lockedFields = saved == null ? [] : lockedLotFields(saved);
  const lockOf = (field: ListingField): string | null =>
    lockedFields.includes(field) ? copy.lockedByImport : null;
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
    const origin = isFromText ? copy.textSourceName : copy.linkSourceName;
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
      Object.fromEntries(
        Object.entries(current).filter(([key]) => !fields.some((field) => field === key)),
      ),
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
    return filledParts.includes(part) ? copy.filledByPostalCode : null;
  };
  const cityNames = useCityNames(place.state);
  const neighborhoodNames = useNeighborhoodNames(props.groupId, place.state, place.city);
  return (
    <>
      {isLinkShown(entry) ? (
        <>
          <LinkField
            defaultValue={saved?.link}
            disabledReason={saved != null && isLinkLocked(saved) ? copy.lockedByImport : null}
            hint={copy.lotLinkHint}
            label={copy.link}
            name="link"
            onChange={(link) => reading.readLink(link)}
          />
          <ListingReadingPanel reading={reading} />
        </>
      ) : null}
      {areFieldsHidden(entry) ? (
        <Stack align={Alignment.START}>
          <Button
            onClick={() => chooseEntry(LotEntry.MANUAL)}
            size={ButtonSize.SMALL}
            tone={ButtonTone.TEXT}
            trailingIcon={ArrowRightIcon}
          >
            {copy.manualEntry}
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
          hint={props.isLooking ? copy.postalCodeLooking : copy.postalCodeHint}
          label={copy.postalCode}
          name="postalCode"
          onChange={(typed) => props.choosePostalCode(typed)}
        />
        <TextField
          disabledReason={props.disabledReasonOf('address')}
          hint={props.hintOf(ListingField.ADDRESS)}
          isRequired
          label={copy.street}
          name="address"
          onChange={props.change('address')}
          value={props.place.address}
        />
      </FieldRow>
      <FieldRow>
        <NumberField hint={copy.addressNumberHint} label={copy.addressNumber} name="number" />
        <TextField label={copy.complement} name="complement" />
        <SuggestionField
          disabledReason={props.disabledReasonOf('neighborhood')}
          hint={props.hintOf(ListingField.NEIGHBORHOOD)}
          label={copy.neighborhood}
          name="neighborhood"
          onChange={props.change('neighborhood')}
          suggestions={props.neighborhoodNames}
          suggestionsLabel={copy.neighborhoodSuggestions}
          value={props.place.neighborhood}
        />
      </FieldRow>
      <FieldRow>
        <SelectField
          disabledReason={props.disabledReasonOf('state')}
          hint={props.hintOf(ListingField.STATE)}
          label={copy.state}
          name="state"
          onChange={props.change('state')}
          options={stateOptions}
          value={props.place.state}
        />
        {props.cityNames.length > 0 ? (
          <SelectField
            disabledReason={props.disabledReasonOf('city')}
            hint={props.hintOf(ListingField.CITY)}
            label={copy.city}
            name="city"
            onChange={props.change('city')}
            options={cityOptions(props.cityNames, props.place.city)}
            value={props.place.city}
          />
        ) : (
          <TextField
            disabledReason={
              props.place.state.length === 0
                ? copy.chooseStateFirst
                : props.disabledReasonOf('city')
            }
            label={copy.city}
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
          label={copy.kind}
          name="kind"
          onChange={props.factOf(ListingField.KIND)}
          options={kindOptions}
          value={props.facts[ListingField.KIND]}
        />
        <SelectField
          disabledReason={props.lockOf(ListingField.SALE_TYPE)}
          hint={props.hintOf(ListingField.SALE_TYPE)}
          label={copy.saleType}
          name="saleType"
          onChange={props.factOf(ListingField.SALE_TYPE)}
          options={saleTypeOptions}
          value={props.facts[ListingField.SALE_TYPE]}
        />
      </FieldRow>
      <FieldRow>
        <DecimalField
          disabledReason={props.lockOf(ListingField.PRIVATE_AREA)}
          hint={props.hintOf(ListingField.PRIVATE_AREA, copy.areaHint)}
          label={copy.privateAreaLabel}
          name="privateArea"
          onChange={props.factOf(ListingField.PRIVATE_AREA)}
          value={props.facts[ListingField.PRIVATE_AREA]}
        />
        <DecimalField
          disabledReason={props.lockOf(ListingField.TOTAL_AREA)}
          hint={props.hintOf(ListingField.TOTAL_AREA, copy.areaHint)}
          label={copy.totalAreaLabel}
          name="totalArea"
          onChange={props.factOf(ListingField.TOTAL_AREA)}
          value={props.facts[ListingField.TOTAL_AREA]}
        />
      </FieldRow>
      <FieldRow>
        <NumberField
          disabledReason={props.lockOf(ListingField.BEDROOMS)}
          hint={props.hintOf(ListingField.BEDROOMS, copy.countHint)}
          label={copy.filterBedrooms}
          maximumLength={COUNT_DIGIT_COUNT}
          name="bedrooms"
          onChange={props.factOf(ListingField.BEDROOMS)}
          value={props.facts[ListingField.BEDROOMS]}
        />
        <NumberField
          disabledReason={props.lockOf(ListingField.BATHROOMS)}
          hint={props.hintOf(ListingField.BATHROOMS, copy.countHint)}
          label={copy.filterBathrooms}
          maximumLength={COUNT_DIGIT_COUNT}
          name="bathrooms"
          onChange={props.factOf(ListingField.BATHROOMS)}
          value={props.facts[ListingField.BATHROOMS]}
        />
        <NumberField
          disabledReason={props.lockOf(ListingField.PARKING)}
          hint={props.hintOf(ListingField.PARKING, copy.countHint)}
          label={copy.garage}
          maximumLength={COUNT_DIGIT_COUNT}
          name="parking"
          onChange={props.factOf(ListingField.PARKING)}
          value={props.facts[ListingField.PARKING]}
        />
        {isApartmentKind(props.facts[ListingField.KIND]) ? (
          <NumberField
            disabledReason={props.lockOf(ListingField.FLOOR)}
            hint={props.hintOf(ListingField.FLOOR, copy.floorHint)}
            label={copy.floor}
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
          hint={props.hintOf(ListingField.PRICE, copy.moneyHint)}
          label={copy.firstStagePrice}
          name="price"
          onChange={props.factOf(ListingField.PRICE)}
          value={props.facts[ListingField.PRICE]}
        />
        <MoneyField
          disabledReason={props.lockOf(ListingField.APPRAISAL)}
          hint={props.hintOf(ListingField.APPRAISAL, copy.moneyHint)}
          label={copy.appraisal}
          name="appraisal"
          onChange={props.factOf(ListingField.APPRAISAL)}
          value={props.facts[ListingField.APPRAISAL]}
        />
      </FieldRow>
      <TextField
        disabledReason={props.lockOf(ListingField.RECORD_NUMBER)}
        hint={props.hintOf(ListingField.RECORD_NUMBER)}
        label={copy.recordNumberLabel}
        name="recordNumber"
        onChange={props.factOf(ListingField.RECORD_NUMBER)}
        value={props.facts[ListingField.RECORD_NUMBER]}
      />
      <TextAreaField
        disabledReason={props.lockOf(ListingField.DESCRIPTION)}
        hint={props.hintOf(ListingField.DESCRIPTION)}
        label={copy.description}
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

function cityOptions(names: readonly string[], chosen: string): readonly SelectOption[] {
  const all = chosen.length === 0 || names.includes(chosen) ? names : [chosen, ...names];
  return all.map((name) => ({ label: name, value: name }));
}

export function linkEntryProblems(form: FormData): readonly string[] {
  return [formText(form, 'link').trim().length === 0 ? LINK_MISSING : LINK_UNREAD];
}

export function newLotFrom(form: FormData): NewLotRequest {
  const state = formText(form, 'state').toUpperCase();
  if (state.length !== STATE_CODE_LENGTH) {
    throw new FormError(['state']);
  }
  const address = [
    formText(form, 'address'),
    formText(form, 'number'),
    formText(form, 'complement'),
  ]
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .join(', ');
  const postalCode = postalCodeText(formText(form, 'postalCode'));
  return {
    address: postalCode.length === 0 ? address : addressWithPostalCode(address, postalCode),
    appraisalValueInCents: optionalCents(form, 'appraisal'),
    bathroomCount: optionalWholeNumber(form, 'bathrooms'),
    bedroomCount: optionalWholeNumber(form, 'bedrooms'),
    city: formText(form, 'city'),
    description: formText(form, 'description'),
    floorNumber: optionalWholeNumber(form, 'floorNumber'),
    kind: enumValue(Object.values(PropertyKind), formText(form, 'kind')),
    link: formText(form, 'link'),
    neighborhood: formText(form, 'neighborhood'),
    parkingSpaceCount: optionalWholeNumber(form, 'parking'),
    priceInCents: optionalCents(form, 'price'),
    privateAreaInSquareDecimeters: optionalCents(form, 'privateArea'),
    recordNumber: formText(form, 'recordNumber'),
    saleType: enumValue(Object.values(SaleType), formText(form, 'saleType')),
    state,
    totalAreaInSquareDecimeters: optionalCents(form, 'totalArea'),
  };
}

function postalCodeText(typed: string): string {
  const digits = typed.replaceAll(/\D/gu, '');
  if (digits.length !== POSTAL_CODE_LENGTH) {
    return typed.trim();
  }
  return `${digits.slice(0, POSTAL_CODE_PREFIX_LENGTH)}-${digits.slice(POSTAL_CODE_PREFIX_LENGTH)}`;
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
  onLinkEntryChange?: ((isLinkEntry: boolean) => void) | undefined;
  saved?: Lot | null | undefined;
};

type Place = {
  address: string;
  city: string;
  neighborhood: string;
  state: string;
};

type PlacePart = keyof Place;

type NewLotFormProps = {
  groupId: string;
  triggerSize?: ButtonSize | undefined;
  triggerTone?: ButtonTone | undefined;
};
