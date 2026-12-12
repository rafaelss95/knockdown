import type { SelectOption } from '#source/client/design-system/select';
import type { KnownPlace } from '#source/domain/neighborhood';
import { stateNameOf } from '#source/client/texts/sentences';

export function stateChoices(
  places: readonly KnownPlace[],
  chosen: string,
): readonly SelectOption[] {
  return uniqueNames([places.map((place) => place.state), [chosen]].flat())
    .map((code) => ({ label: stateNameOf(code), value: code }))
    .toSorted((one, other) => one.label.localeCompare(other.label, 'pt-BR'));
}

export function cityChoices(
  places: readonly KnownPlace[],
  state: string,
  chosen: readonly string[],
): readonly SelectOption[] {
  const names: string[] = [];
  for (const place of places) {
    if (state.length > 0 && place.state !== state) {
      continue;
    }
    names.push(place.city);
  }
  return optionsOf([names, chosen].flat());
}

export function neighborhoodChoices(
  places: readonly KnownPlace[],
  state: string,
  cities: readonly string[],
  chosen: readonly string[],
): readonly SelectOption[] {
  return optionsOf([knownNeighborhoods(places, state, cities), chosen].flat());
}

export function keptNeighborhoods(
  places: readonly KnownPlace[],
  state: string,
  cities: readonly string[],
  chosen: readonly string[],
): readonly string[] {
  const known = new Set(knownNeighborhoods(places, state, cities));
  return chosen.filter((name) => known.has(name));
}

function knownNeighborhoods(
  places: readonly KnownPlace[],
  state: string,
  cities: readonly string[],
): readonly string[] {
  const chosenCities = new Set(cities);
  const names: string[] = [];
  for (const place of places) {
    const isElsewhere =
      (state.length > 0 && place.state !== state) ||
      (chosenCities.size > 0 && !chosenCities.has(place.city));
    if (isElsewhere) {
      continue;
    }
    names.push(...place.neighborhoods);
  }
  return names;
}

function optionsOf(names: readonly string[]): readonly SelectOption[] {
  return uniqueNames(names)
    .toSorted((one, other) => one.localeCompare(other, 'pt-BR'))
    .map((name) => ({ label: name, value: name }));
}

function uniqueNames(names: readonly string[]): readonly string[] {
  return [...new Set(names)].filter((name) => name.length > 0);
}
