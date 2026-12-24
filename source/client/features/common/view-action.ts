import { useState } from 'react';
import { problemsOf } from '#source/client/api/transport';

export function useViewAction<T>(show: (view: T) => void): ViewAction<T> {
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const attempt = async (work: () => Promise<void>): Promise<boolean> => {
    setProblems([]);
    setIsSaving(true);
    try {
      await work();
      return true;
    } catch (error) {
      setProblems(problemsOf(error));
      return false;
    } finally {
      setIsSaving(false);
    }
  };
  const run = async (call: () => Promise<T>): Promise<boolean> =>
    attempt(async () => {
      show(await call());
    });
  return { attempt, isSaving: () => isSaving, problems: () => problems, run };
}

export type ViewAction<T> = {
  attempt: (work: () => Promise<void>) => Promise<boolean>;
  isSaving: () => boolean;
  problems: () => readonly string[];
  run: (call: () => Promise<T>) => Promise<boolean>;
};
