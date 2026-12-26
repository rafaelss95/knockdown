import type { NewLotRequest } from '#source/contract/api';
import { enumValue } from '#source/client/enums';
import { FormError, formText, optionalCents, optionalWholeNumber } from '#source/client/forms';
import { addressWithPostalCode } from '#source/client/texts/sentences';
import { SaleType } from '#source/domain/diligence';
import { PropertyKind } from '#source/domain/lot';

const LINK_MISSING = 'link-missing';
const LINK_UNREAD = 'link-unread';
const STATE_CODE_LENGTH = 2;

export function linkEntryProblems(form: FormData): ReadonlyArray<string> {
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
  const postalCode = formText(form, 'postalCode');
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
