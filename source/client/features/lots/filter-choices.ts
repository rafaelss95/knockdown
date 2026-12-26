import type { LotStatus } from '#source/domain/lot-status';
import { optionsOf } from '#source/client/features/common/select-options';
import { lotStatusLabel, verdictLabel } from '#source/client/texts/group-labels';
import { lotStatuses } from '#source/domain/lot-status';
import { Verdict } from '#source/domain/verdict';

export const ANY_VALUE = '';
export const verdicts = [
  Verdict.WORTHWHILE,
  Verdict.BELOW_TARGET,
  Verdict.INCOMPLETE,
  Verdict.LOSS,
] as const;
export const verdictOptions = optionsOf(verdicts, verdictLabel);
export const standingOptions = optionsOf(lotStatuses, lotStatusLabel);

export function chosenStatuses(values: ReadonlyArray<string>): ReadonlyArray<LotStatus> {
  const chosen = chosenAll(lotStatuses, values);
  return chosen.length === 0 ? lotStatuses : chosen;
}

export function chosenAll<T extends string>(
  options: ReadonlyArray<T>,
  values: ReadonlyArray<string>,
): ReadonlyArray<T> {
  return options.filter((option) => values.includes(option));
}
