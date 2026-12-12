import type { SelectOption } from '#source/client/design-system/select';
import { propertyKindLabel, saleTypeLabel } from '#source/client/texts/lot-labels';
import { SaleType } from '#source/domain/diligence';
import { PropertyKind } from '#source/domain/lot';

export const kindOptions = Object.values(PropertyKind).map((kind) => ({
  label: propertyKindLabel(kind),
  value: kind,
}));
export const saleTypeOptions = Object.values(SaleType).map((saleType) => ({
  label: saleTypeLabel(saleType),
  value: saleType,
}));

export function cityOptions(names: readonly string[], chosen: string): readonly SelectOption[] {
  const all = chosen.length === 0 || names.includes(chosen) ? names : [chosen, ...names];
  return all.map((name) => ({ label: name, value: name }));
}
