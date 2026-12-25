import type { Lot, PropertyKind } from '#source/domain/lot';
import { propertyKindLabel } from '#source/client/texts/lot-labels';

const MAP_SEARCH_URL = 'https://www.google.com/maps/search/?api=1&query=';

export function lotTitle(lot: TitledLot): string {
  return `${propertyKindLabel(lot.kind)} · ${lot.address}`;
}

export function mapLink(lot: Lot): string {
  const place = [lot.address, lot.neighborhood, lot.city ?? '', lot.state]
    .filter((part) => part.length > 0)
    .join(', ');
  return `${MAP_SEARCH_URL}${encodeURIComponent(place)}`;
}

type TitledLot = { address: string; kind: PropertyKind };
