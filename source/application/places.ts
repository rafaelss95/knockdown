import type { Ports } from '#source/application/ports.ts';
import type { PostalAddress } from '#source/domain/place.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { isPostalCode, isStateCode } from '#source/domain/place.ts';

export async function postalAddress(
  ports: Ports,
  postalCode: string,
): Promise<PostalAddress | null> {
  const digits = postalCode.replaceAll(/\D/gu, '');
  if (!isPostalCode(digits)) {
    throw new ValidationError(['postal-code']);
  }
  return ports.places.address(digits);
}

export async function stateCities(ports: Ports, state: string): Promise<readonly string[]> {
  const code = state.toUpperCase();
  if (!isStateCode(code)) {
    throw new ValidationError(['state']);
  }
  return ports.places.cities(code);
}
