import { createContext, useContext } from 'react';

export const FormScope = createContext(false);

export function useIsInsideForm(): boolean {
  return useContext(FormScope);
}
