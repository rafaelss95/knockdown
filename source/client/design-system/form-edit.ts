import { createContext, useContext } from 'react';

export const FormEdit = createContext<(() => void) | null>(null);

export function useFormEdit(): () => void {
  const edit = useContext(FormEdit);
  return () => edit?.();
}
