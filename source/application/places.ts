import type { Person, Ports } from '#source/application/ports.ts';
import type { PostalAddress } from '#source/domain/place.ts';
import { requireGroup } from '#source/application/access.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { normalizedPlaceName } from '#source/domain/lot.ts';
import { neighborhoodNames } from '#source/domain/neighborhood.ts';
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

export async function groupNeighborhoods(
  ports: Ports,
  actor: Person,
  groupId: string,
  place: CityPlace,
): Promise<readonly string[]> {
  const group = await requireGroup(ports, actor.id, groupId);
  const state = place.state.toUpperCase();
  if (!isStateCode(state)) {
    throw new ValidationError(['state']);
  }
  if (normalizedPlaceName(place.city).length === 0) {
    throw new ValidationError(['city']);
  }
  const opportunities = await ports.opportunities.forGroup(group.id);
  const places = [
    opportunities.map((opportunity) => opportunity.lot),
    group.assumptions.cityPrices,
  ].flat();
  return neighborhoodNames(places, state, place.city);
}

type CityPlace = {
  city: string;
  state: string;
};
