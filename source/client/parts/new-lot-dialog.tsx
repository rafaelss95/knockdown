import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import type { ButtonSize, ButtonTone } from '#source/client/parts/button.tsx';
import type { SelectOption } from '#source/client/parts/select.tsx';
import type { NewLotRequest } from '#source/contract/api.ts';
import type { ListingSuggestion } from '#source/domain/listing-reading.ts';
import { createLot } from '#source/client/api/groups.ts';
import { loadCities, stateCodes } from '#source/client/api/places.ts';
import { lookUpPostalCode } from '#source/client/api/postal-codes.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import {
  addressWithPostalCode,
  copy,
  propertyKindLabel,
  saleTypeLabel,
  stateNameOf,
} from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { centsToField } from '#source/client/format.ts';
import { FormError, formText, optionalCents, optionalWholeNumber } from '#source/client/forms.ts';
import { useListingReading } from '#source/client/listing-reading.ts';
import { SelectField, TextAreaField, TextField, TextKind } from '#source/client/parts/fields.tsx';
import { FormDialog } from '#source/client/parts/form-dialog.tsx';
import { IconKind } from '#source/client/parts/icon.tsx';
import { ListingReadingPanel } from '#source/client/parts/listing-reading-panel.tsx';
import { lotPath } from '#source/client/paths.ts';
import { SaleType } from '#source/domain/diligence.ts';
import { ListingField } from '#source/domain/listing-reading.ts';
import { PropertyKind } from '#source/domain/lot.ts';

const STATE_CODE_LENGTH = 2;
const FLOOR_DIGIT_COUNT = 2;
const emptyPlace: Place = { address: '', city: '', district: '', state: '' };
const emptyCities: StateCities = { names: [], state: '' };
const placeParts = ['address', 'city', 'district', 'state'] as const;
const COUNT_DIGIT_COUNT = 2;
const emptyFacts: LotFacts = {
  [ListingField.APPRAISAL]: '',
  [ListingField.BATHROOMS]: '',
  [ListingField.BEDROOMS]: '',
  [ListingField.FLOOR]: '',
  [ListingField.KIND]: PropertyKind.APARTMENT,
  [ListingField.PARKING]: '',
  [ListingField.PRICE]: '',
  [ListingField.PRIVATE_AREA]: '',
  [ListingField.SALE_TYPE]: SaleType.JUDICIAL,
  [ListingField.TOTAL_AREA]: '',
};
const stateOptions: readonly SelectOption[] = stateCodes
  .map((code) => ({ label: stateNameOf(code), value: code }))
  .toSorted((one, other) => one.label.localeCompare(other.label, 'pt-BR'));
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

export function NewLotDialog(props: NewLotDialogProps): ReactNode {
  const navigate = useNavigate();
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const submit = async (form: FormData): Promise<boolean> => {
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
      isSaving={isSaving}
      onSubmit={submit}
      problems={problems}
      submitLabel={copy.save}
      title={copy.addOpportunity}
      triggerIcon={IconKind.PLUS}
      triggerLabel={copy.addOpportunity}
      triggerSize={props.triggerSize}
      triggerTone={props.triggerTone}
    >
      <NewLotFields groupId={props.groupId} />
    </FormDialog>
  );
}

export function NewLotFields(props: NewLotFieldsProps): ReactNode {
  const [place, setPlace] = useState<Place>(emptyPlace);
  const [facts, setFacts] = useState<LotFacts>(emptyFacts);
  const reading = useListingReading(props.groupId);
  const [isLooking, setIsLooking] = useState(false);
  const [filledParts, setFilledParts] = useState<readonly PlacePart[]>([]);
  const accept = (suggestion: ListingSuggestion): void => {
    reading.settle(suggestion);
    const { field, value } = suggestion;
    switch (field) {
      case ListingField.ADDRESS:
      case ListingField.CITY:
      case ListingField.DISTRICT:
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
      case ListingField.FLOOR:
      case ListingField.KIND:
      case ListingField.PARKING:
      case ListingField.SALE_TYPE:
        setFacts((current) => ({ ...current, [field]: String(value) }));
        break;
    }
  };
  const factOf =
    (field: ListingField) =>
    (value: string): void => {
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
        district: address.district,
        state: address.state,
      };
      setPlace(next);
      setFilledParts(placeParts.filter((part) => next[part].length > 0));
    });
  };
  const change =
    (key: PlacePart) =>
    (value: string): void => {
      setPlace((current) =>
        key === 'state'
          ? { ...current, city: '', district: '', state: value }
          : { ...current, [key]: value },
      );
    };
  const disabledReasonOf = (part: PlacePart): string | null =>
    filledParts.includes(part) ? copy.filledByPostalCode : null;
  const [cities, setCities] = useState<StateCities>(emptyCities);
  useEffect(() => {
    if (place.state.length === 0) {
      return keepNothing;
    }
    let isCurrent = true;
    void loadCities(place.state).then((names) => {
      if (isCurrent) {
        setCities({ names, state: place.state });
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [place.state]);
  const cityNames = cities.state === place.state ? cities.names : [];
  return (
    <>
      <TextField
        hint={copy.lotLinkHint}
        kind={TextKind.URL}
        label={copy.link}
        name="link"
        onChange={(link) => reading.readLink(link)}
      />
      <ListingReadingPanel onAccept={accept} reading={reading} />
      <div className="field-row">
        <TextField
          autoComplete="postal-code"
          hint={isLooking ? copy.postalCodeLooking : copy.postalCodeHint}
          kind={TextKind.POSTAL_CODE}
          label={copy.postalCode}
          name="postalCode"
          onChange={choosePostalCode}
        />
        <TextField
          isRequired
          label={copy.street}
          disabledReason={disabledReasonOf('address')}
          name="address"
          onChange={change('address')}
          value={place.address}
        />
      </div>
      <div className="field-row">
        <TextField
          hint={copy.addressNumberHint}
          kind={TextKind.NUMERIC}
          label={copy.addressNumber}
          name="number"
        />
        <TextField label={copy.complement} name="complement" />
        <TextField
          disabledReason={disabledReasonOf('district')}
          label={copy.district}
          name="district"
          onChange={change('district')}
          value={place.district}
        />
      </div>
      <div className="field-row">
        <SelectField
          disabledReason={disabledReasonOf('state')}
          label={copy.state}
          name="state"
          onChange={change('state')}
          options={stateOptions}
          value={place.state}
        />
        {cityNames.length > 0 ? (
          <SelectField
            disabledReason={disabledReasonOf('city')}
            label={copy.city}
            name="city"
            onChange={change('city')}
            options={cityOptions(cityNames, place.city)}
            value={place.city}
          />
        ) : (
          <TextField
            disabledReason={
              place.state.length === 0 ? copy.chooseStateFirst : disabledReasonOf('city')
            }
            label={copy.city}
            name="city"
            onChange={change('city')}
            value={place.city}
          />
        )}
      </div>
      <div className="field-row">
        <SelectField
          label={copy.kind}
          name="kind"
          onChange={factOf(ListingField.KIND)}
          options={kindOptions}
          value={facts[ListingField.KIND]}
        />
        <SelectField
          label={copy.saleType}
          name="saleType"
          onChange={factOf(ListingField.SALE_TYPE)}
          options={saleTypeOptions}
          value={facts[ListingField.SALE_TYPE]}
        />
      </div>
      <div className="field-row">
        <TextField
          hint={copy.areaHint}
          kind={TextKind.DECIMAL}
          label={copy.privateAreaLabel}
          name="privateArea"
          onChange={factOf(ListingField.PRIVATE_AREA)}
          value={facts[ListingField.PRIVATE_AREA]}
        />
        <TextField
          hint={copy.areaHint}
          kind={TextKind.DECIMAL}
          label={copy.totalAreaLabel}
          name="totalArea"
          onChange={factOf(ListingField.TOTAL_AREA)}
          value={facts[ListingField.TOTAL_AREA]}
        />
      </div>
      <div className="field-row">
        <TextField
          hint={copy.countHint}
          kind={TextKind.NUMERIC}
          label={copy.filterBedrooms}
          maximumLength={COUNT_DIGIT_COUNT}
          name="bedrooms"
          onChange={factOf(ListingField.BEDROOMS)}
          value={facts[ListingField.BEDROOMS]}
        />
        <TextField
          hint={copy.countHint}
          kind={TextKind.NUMERIC}
          label={copy.filterBathrooms}
          maximumLength={COUNT_DIGIT_COUNT}
          name="bathrooms"
          onChange={factOf(ListingField.BATHROOMS)}
          value={facts[ListingField.BATHROOMS]}
        />
        <TextField
          hint={copy.countHint}
          kind={TextKind.NUMERIC}
          label={copy.garage}
          maximumLength={COUNT_DIGIT_COUNT}
          name="parking"
          onChange={factOf(ListingField.PARKING)}
          value={facts[ListingField.PARKING]}
        />
        {facts[ListingField.KIND] === PropertyKind.APARTMENT ? (
          <TextField
            hint={copy.floorHint}
            kind={TextKind.NUMERIC}
            label={copy.floor}
            maximumLength={FLOOR_DIGIT_COUNT}
            name="floorNumber"
            onChange={factOf(ListingField.FLOOR)}
            value={facts[ListingField.FLOOR]}
          />
        ) : null}
      </div>
      <div className="field-row">
        <TextField
          hint={copy.moneyHint}
          kind={TextKind.DECIMAL}
          label={copy.firstStagePrice}
          name="price"
          onChange={factOf(ListingField.PRICE)}
          value={facts[ListingField.PRICE]}
        />
        <TextField
          hint={copy.moneyHint}
          kind={TextKind.DECIMAL}
          label={copy.appraisal}
          name="appraisal"
          onChange={factOf(ListingField.APPRAISAL)}
          value={facts[ListingField.APPRAISAL]}
        />
      </div>
      <TextAreaField label={copy.description} name="description" />
    </>
  );
}

function placePartOf(field: PlaceField): PlacePart {
  switch (field) {
    case ListingField.ADDRESS:
      return 'address';
    case ListingField.CITY:
      return 'city';
    case ListingField.DISTRICT:
      return 'district';
  }
}

function cityOptions(names: readonly string[], chosen: string): readonly SelectOption[] {
  const all = chosen.length === 0 || names.includes(chosen) ? names : [chosen, ...names];
  return all.map((name) => ({ label: name, value: name }));
}

function keepNothing(): null {
  return null;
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
    district: formText(form, 'district'),
    floorNumber: optionalWholeNumber(form, 'floorNumber'),
    kind: enumValue(Object.values(PropertyKind), formText(form, 'kind')),
    link: formText(form, 'link'),
    parkingSpaceCount: optionalWholeNumber(form, 'parking'),
    priceInCents: optionalCents(form, 'price'),
    privateAreaInSquareDecimeters: optionalCents(form, 'privateArea'),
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
  ListingField.ADDRESS | ListingField.CITY | ListingField.DISTRICT | ListingField.STATE
>;

type PlaceField = ListingField.ADDRESS | ListingField.CITY | ListingField.DISTRICT;

type NewLotFieldsProps = {
  groupId: string;
};

type StateCities = {
  names: readonly string[];
  state: string;
};

type Place = {
  address: string;
  city: string;
  district: string;
  state: string;
};

type PlacePart = keyof Place;

type NewLotDialogProps = {
  groupId: string;
  triggerSize?: ButtonSize | undefined;
  triggerTone?: ButtonTone | undefined;
};
