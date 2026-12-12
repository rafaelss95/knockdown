import { useState } from 'react';
import { problemsOf } from '#source/client/api/transport';

export function useViewAction<T>(show: (view: T) => void): ViewAction<T> {
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const run = async (call: () => Promise<T>): Promise<boolean> => {
    setProblems([]);
    setIsSaving(true);
    try {
      const view = await call();
      setProblems([]);
      show(view);
      return true;
    } catch (error) {
      setProblems(problemsOf(error));
      return false;
    } finally {
      setIsSaving(false);
    }
  };
  const attempt = async (work: () => Promise<void>): Promise<boolean> => {
    setProblems([]);
    setIsSaving(true);
    try {
      await work();
      setProblems([]);
      return true;
    } catch (error) {
      setProblems(problemsOf(error));
      return false;
    } finally {
      setIsSaving(false);
    }
  };
  return { attempt, isSaving: () => isSaving, problems: () => problems, run };
}

export type ViewAction<T> = {
  readonly attempt: (work: () => Promise<void>) => Promise<boolean>;
  readonly isSaving: () => boolean;
  readonly problems: () => readonly string[];
  readonly run: (call: () => Promise<T>) => Promise<boolean>;
};
