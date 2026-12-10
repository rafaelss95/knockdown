import type { Lot } from "#source/domain/lot.ts";
import { copy, propertyKindLabel, saleTypeLabel } from "#source/client/copy.ts";
import { formatArea, formatMoney, formatPercent } from "#source/client/format.ts";

const MAP_SEARCH_URL = "https://www.google.com/maps/search/?api=1&query=";

export function lotTitle(lot: Lot): string {
  return `${propertyKindLabel(lot.kind)} · ${lot.address}`;
}

export function lotFactsText(lot: Lot): string {
  const place = [lot.district, lot.city ?? copy.locationPending]
    .filter((part) => part.length > 0)
    .join(", ");
  return presentParts([
    `${place} - ${lot.state}`,
    lot.saleType == null ? "" : saleTypeLabel(lot.saleType),
    formatArea(lot.privateAreaInSquareDecimeters),
  ]);
}

export function lotPricesText(lot: Lot): string {
  return presentParts([
    labeled(copy.price, formatMoney(lot.priceInCents)),
    labeled(copy.appraisal, formatMoney(lot.appraisalValueInCents)),
    labeled(copy.discount, formatPercent(lot.discountInBasisPoints)),
  ]);
}

export function mapLink(lot: Lot): string {
  const place = [lot.address, lot.district, lot.city ?? "", lot.state]
    .filter((part) => part.length > 0)
    .join(", ");
  return `${MAP_SEARCH_URL}${encodeURIComponent(place)}`;
}

function labeled(label: string, value: string): string {
  return value.length === 0 ? "" : `${label} ${value}`;
}

function presentParts(parts: readonly string[]): string {
  return parts.filter((part) => part.length > 0).join(" · ");
}
