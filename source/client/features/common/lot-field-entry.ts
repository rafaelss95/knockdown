import { useRef, useState } from 'react';
import type { ListingSuggestion } from '#source/domain/listing-reading';
import type { Lot } from '#source/domain/lot';
import { lookUpPostalCode } from '#source/client/api/places';
import { copy } from '#source/client/copy';
import { digitsOnly } from '#source/client/design-system/masks';
import { enumValue } from '#source/client/enums';
import { useCityNames, useNeighborhoodNames } from '#source/client/features/common/place-names';
import { centsToField, countToField } from '#source/client/format';
import { screenCopy } from '#source/client/texts/screen-copy';
import { suggestionSourceText } from '#source/client/texts/sentences';
import { SaleType } from '#source/domain/diligence';
import { ListingField } from '#source/domain/listing-reading';
import { PropertyKind } from '#source/domain/lot';
import { POSTAL_CODE_LENGTH } from '#source/domain/place';

const centsFields: ReadonlySet<ListingField> = new Set([
  ListingField.APPRAISAL,
  ListingField.PRICE,
  ListingField.PRIVATE_AREA,
  ListingField.TOTAL_AREA,
]);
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
const emptyPlace: Place = { address: '', city: '', neighborhood: '', state: '' };
const emptySources: ReadingSources = {};
const placeFields: Readonly<Record<PlacePart, ListingField>> = {
  address: ListingField.ADDRESS,
  city: ListingField.CITY,
  neighborhood: ListingField.NEIGHBORHOOD,
  state: ListingField.STATE,
};
const placeParts = ['address', 'city', 'neighborhood', 'state'] as const;

export function useLotFieldEntry(source: FieldEntrySource): LotFieldEntry {
  const { lockedFields, saved } = source;
  const [facts, setFacts] = useState<LotFacts>(saved == null ? emptyFacts : factsOf(saved));
  const { forget, hintOf, keep } = useReadingSources();
  const places = usePlaceEntry(saved, forget);
  const { place } = places;
  const lockOf = (field: ListingField): string | null =>
    lockedFields.includes(field) ? copy.lot.lockedByImport : null;
  const fillOne = ({ field, value }: ListingSuggestion): void => {
    if (lockedFields.includes(field)) {
      return;
    }
    const part = placeParts.find((each) => placeFields[each] === field);
    if (part != null) {
      places.put(part, String(value));
      return;
    }
    setFacts((current) => ({ ...current, [field]: suggestedText(field, value) }));
  };
  return {
    change: places.change,
    choosePostalCode: places.choosePostalCode,
    cityNames: useCityNames(place.state),
    disabledReasonOf: (part): string | null => {
      const filled = places.filledParts.includes(part)
        ? screenCopy.address.filledByPostalCode
        : null;
      return lockOf(placeFields[part]) ?? filled;
    },
    factOf: (field) => (value) => {
      forget([field]);
      setFacts((current) => ({ ...current, [field]: value }));
    },
    facts,
    fill: (suggestions, isFromText): void => {
      const quotes: ReadingSources = {};
      for (const suggestion of suggestions) {
        quotes[suggestion.field] = suggestionSourceText(originName(isFromText), suggestion.quote);
        fillOne(suggestion);
      }
      keep(quotes);
    },
    hintOf,
    isLooking: places.isLooking,
    lockOf,
    neighborhoodNames: useNeighborhoodNames(source.groupId, place.state, place.city),
    place,
  };
}

function suggestedText(field: ListingField, value: ListingSuggestion['value']): string {
  return centsFields.has(field) && typeof value === 'number' ? centsToField(value) : String(value);
}

function originName(isFromText: boolean): string {
  return isFromText ? screenCopy.reading.textSourceName : screenCopy.reading.linkSourceName;
}

function useReadingSources(): SourceEntry {
  const [sources, setSources] = useState<ReadingSources>(emptySources);
  return {
    forget: (fields): void => {
      setSources((current) =>
        Object.fromEntries(
          Object.entries(current).filter(([key]) => enumValue(fields, key) == null),
        ),
      );
    },
    hintOf: (field, hint) => sources[field] ?? hint,
    keep: (quotes): void => {
      setSources((current) => ({ ...current, ...quotes }));
    },
  };
}

function usePlaceEntry(saved: Lot | null, forget: SourceEntry['forget']): PlaceEntry {
  const [place, setPlace] = useState<Place>(saved == null ? emptyPlace : placeOf(saved));
  const [isLooking, setIsLooking] = useState(false);
  const [filledParts, setFilledParts] = useState<ReadonlyArray<PlacePart>>([]);
  const asked = useRef('');
  const fillAddress = async (digits: string): Promise<void> => {
    const address = await lookUpPostalCode(digits);
    if (asked.current !== digits) {
      return;
    }
    setIsLooking(false);
    if (address == null) {
      return;
    }
    const { city, neighborhood, state, street } = address;
    const next: Place = { address: street, city, neighborhood, state };
    forget(Object.values(placeFields));
    setPlace(next);
    setFilledParts(placeParts.filter((part) => next[part].length > 0));
  };
  return {
    change: (part) => (value) => {
      forget(fieldsResetBy(part));
      setPlace((current) => changedPlace(current, part, value));
    },
    choosePostalCode: (typed): void => {
      const digits = digitsOnly(typed);
      if (digits === asked.current) {
        return;
      }
      asked.current = digits;
      setFilledParts([]);
      const isWhole = digits.length === POSTAL_CODE_LENGTH;
      setIsLooking(isWhole);
      if (isWhole) {
        fillAddress(digits).catch(reportError);
      }
    },
    filledParts,
    isLooking,
    place,
    put: (part, value): void => {
      setPlace((current) => ({ ...current, [part]: value }));
    },
  };
}

function fieldsResetBy(part: PlacePart): ReadonlyArray<ListingField> {
  return part === 'state'
    ? [ListingField.STATE, ListingField.CITY, ListingField.NEIGHBORHOOD]
    : [placeFields[part]];
}

function changedPlace(place: Place, part: PlacePart, value: string): Place {
  return part === 'state'
    ? { ...place, city: '', neighborhood: '', state: value }
    : { ...place, [part]: value };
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
    [ListingField.APPRAISAL]: centsToField(lot.appraisalValueInCents),
    [ListingField.BATHROOMS]: countToField(lot.bathroomCount),
    [ListingField.BEDROOMS]: countToField(lot.bedroomCount),
    [ListingField.DESCRIPTION]: lot.description,
    [ListingField.FLOOR]: countToField(lot.floorNumber),
    [ListingField.KIND]: lot.kind,
    [ListingField.PARKING]: countToField(lot.parkingSpaceCount),
    [ListingField.PRICE]: centsToField(lot.priceInCents),
    [ListingField.PRIVATE_AREA]: centsToField(lot.privateAreaInSquareDecimeters),
    [ListingField.RECORD_NUMBER]: lot.recordNumber,
    [ListingField.SALE_TYPE]: lot.saleType ?? '',
    [ListingField.TOTAL_AREA]: centsToField(lot.totalAreaInSquareDecimeters),
  };
}

type ChangeText = (value: string) => void;

type FactField = Exclude<
  ListingField,
  ListingField.ADDRESS | ListingField.CITY | ListingField.NEIGHBORHOOD | ListingField.STATE
>;

type FieldEntrySource = {
  groupId: string;
  lockedFields: ReadonlyArray<ListingField>;
  saved: Lot | null;
};

type LotFacts = Readonly<Record<FactField, string>>;

export type LotFieldEntry = {
  change: (part: PlacePart) => ChangeText;
  choosePostalCode: ChangeText;
  cityNames: ReadonlyArray<string>;
  disabledReasonOf: (part: PlacePart) => string | null;
  factOf: (field: ListingField) => ChangeText;
  facts: LotFacts;
  fill: (suggestions: ReadonlyArray<ListingSuggestion>, isFromText: boolean) => void;
  hintOf: SourceEntry['hintOf'];
  isLooking: boolean;
  lockOf: (field: ListingField) => string | null;
  neighborhoodNames: ReadonlyArray<string>;
  place: Place;
};

type Place = { address: string; city: string; neighborhood: string; state: string };

type PlaceEntry = {
  change: (part: PlacePart) => ChangeText;
  choosePostalCode: ChangeText;
  filledParts: ReadonlyArray<PlacePart>;
  isLooking: boolean;
  place: Place;
  put: (part: PlacePart, value: string) => void;
};

type PlacePart = keyof Place;

type ReadingSources = Partial<Record<ListingField, string>>;

type SourceEntry = {
  forget: (fields: ReadonlyArray<ListingField>) => void;
  hintOf: (field: ListingField, hint?: string) => string | undefined;
  keep: (quotes: ReadingSources) => void;
};
