import { useEffect, useState } from 'react';
import { loadCities, loadNeighborhoods } from '#source/client/api/places';

const NEIGHBORHOOD_DELAY_IN_MILLISECONDS = 300;
const emptyNames: LoadedNames = { key: '', names: [] };

export function useCityNames(state: string): readonly string[] {
  const [loaded, setLoaded] = useState<LoadedNames>(emptyNames);
  useEffect(() => {
    if (state.length === 0) {
      return keepNothing;
    }
    let isCurrent = true;
    void loadCities(state).then((names) => {
      if (isCurrent) {
        setLoaded({ key: state, names });
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [state]);
  return loaded.key === state ? loaded.names : [];
}

export function useNeighborhoodNames(
  groupId: string,
  state: string,
  city: string,
): readonly string[] {
  const [loaded, setLoaded] = useState<LoadedNames>(emptyNames);
  const cityName = city.trim();
  const key = `${state}/${cityName}`;
  useEffect(() => {
    if (state.length === 0 || cityName.length === 0) {
      return keepNothing;
    }
    let isCurrent = true;
    const timer = setTimeout(() => {
      void loadNeighborhoods(groupId, { city: cityName, state }).then((names) => {
        if (isCurrent) {
          setLoaded({ key, names });
        }
      });
    }, NEIGHBORHOOD_DELAY_IN_MILLISECONDS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [cityName, groupId, key, state]);
  return loaded.key === key ? loaded.names : [];
}

function keepNothing(): null {
  return null;
}

type LoadedNames = { readonly key: string; readonly names: readonly string[] };
