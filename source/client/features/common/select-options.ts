import type { SelectOption } from '#source/client/design-system/select';
import { funnelColumnLabel, shareModeLabel } from '#source/client/texts/group-labels';
import { propertyKindLabel, saleTypeLabel } from '#source/client/texts/lot-labels';
import { SaleType } from '#source/domain/diligence';
import { funnelColumns } from '#source/domain/funnel';
import { ShareMode } from '#source/domain/group';
import { PropertyKind } from '#source/domain/lot';

export const columnOptions = optionsOf(funnelColumns, funnelColumnLabel);
export const kindOptions = optionsOf(Object.values(PropertyKind), propertyKindLabel);
export const saleTypeOptions = optionsOf(Object.values(SaleType), saleTypeLabel);
export const shareModeOptions = optionsOf(Object.values(ShareMode), shareModeLabel);

export function optionsOf<Value extends string>(
  values: ReadonlyArray<Value>,
  labelOf: (value: Value) => string,
): ReadonlyArray<SelectOption> {
  return values.map((value) => ({ label: labelOf(value), value }));
}

export function cityOptions(
  names: ReadonlyArray<string>,
  chosen: string,
): ReadonlyArray<SelectOption> {
  const all = chosen.length === 0 || names.includes(chosen) ? names : [chosen, ...names];
  return all.map((name) => ({ label: name, value: name }));
}
