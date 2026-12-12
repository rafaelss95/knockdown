import type { Person, Ports } from '#source/application/ports';
import type { PostalAddress } from '#source/domain/place';
import { requireGroup } from '#source/application/access';
import { ValidationError } from '#source/application/validation-error';
import { normalizedPlaceName } from '#source/domain/lot';
import { neighborhoodNames } from '#source/domain/neighborhood';
import { isPostalCode, isStateCode } from '#source/domain/place';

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

type CityPlace = { readonly city: string; readonly state: string };
