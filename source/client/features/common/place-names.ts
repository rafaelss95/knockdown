import { useEffect, useState } from 'react';
import { loadCities, loadNeighborhoods } from '#source/client/api/places';

const NEIGHBORHOOD_DELAY_IN_MILLISECONDS = 300;
const emptyNames: LoadedNames = { key: '', names: [] };

export function useCityNames(state: string): ReadonlyArray<string> {
  const [loaded, setLoaded] = useState<LoadedNames>(emptyNames);
  useEffect(() => {
    if (state.length === 0) {
      return;
    }
    let isCurrent = true;
    const load = async (): Promise<void> => {
      const names = await loadCities(state);
      if (isCurrent) {
        setLoaded({ key: state, names });
      }
    };
    load().catch(reportError);
    return (): void => {
      isCurrent = false;
    };
  }, [state]);
  return loaded.key === state ? loaded.names : [];
}

export function useNeighborhoodNames(
  groupId: string,
  state: string,
  city: string,
): ReadonlyArray<string> {
  const [loaded, setLoaded] = useState<LoadedNames>(emptyNames);
  const cityName = city.trim();
  const key = `${state}/${cityName}`;
  useEffect(() => {
    if (state.length === 0 || cityName.length === 0) {
      return;
    }
    let isCurrent = true;
    const load = async (): Promise<void> => {
      const names = await loadNeighborhoods(groupId, { city: cityName, state });
      if (isCurrent) {
        setLoaded({ key, names });
      }
    };
    const timer = setTimeout(() => {
      load().catch(reportError);
    }, NEIGHBORHOOD_DELAY_IN_MILLISECONDS);
    return (): void => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [cityName, groupId, key, state]);
  return loaded.key === key ? loaded.names : [];
}

type LoadedNames = { key: string; names: ReadonlyArray<string> };
