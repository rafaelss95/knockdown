import type { NewLotRequest } from '#source/contract/api';
import { enumValue } from '#source/client/enums';
import { FormError, formText, optionalCents, optionalWholeNumber } from '#source/client/forms';
import { addressWithPostalCode } from '#source/client/texts/sentences';
import { SaleType } from '#source/domain/diligence';
import { PropertyKind } from '#source/domain/lot';

const LINK_MISSING = 'link-missing';
const LINK_UNREAD = 'link-unread';
const POSTAL_CODE_LENGTH = 8;
const POSTAL_CODE_PREFIX_LENGTH = 5;
const STATE_CODE_LENGTH = 2;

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
