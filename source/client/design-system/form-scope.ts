import { createContext, useContext } from 'react';

export const FormScope = createContext(false);
export const FormBusy = createContext(false);
export const DialogLock = createContext<((isLocked: boolean) => void) | null>(null);

export function useIsInsideForm(): boolean {
  return useContext(FormScope);
}

export function useIsFormBusy(): boolean {
  return useContext(FormBusy);
}
