import { createSignal } from "solid-js";
import type { LotPageView } from "#source/contract/api.ts";
import { problemsOf } from "#source/client/api/transport.ts";

export function createLotAction(show: (view: LotPageView) => void): LotAction {
  const [problems, setProblems] = createSignal<readonly string[]>([]);
  const [isSaving, setSaving] = createSignal(false);
  const run = async (call: () => Promise<LotPageView>): Promise<boolean> => {
    setSaving(true);
    try {
      const view = await call();
      setProblems([]);
      show(view);
      return true;
    } catch (error) {
      setProblems(problemsOf(error));
      return false;
    } finally {
      setSaving(false);
    }
  };
  const attempt = async (work: () => Promise<void>): Promise<boolean> => {
    setSaving(true);
    try {
      await work();
      setProblems([]);
      return true;
    } catch (error) {
      setProblems(problemsOf(error));
      return false;
    } finally {
      setSaving(false);
    }
  };
  return { attempt, isSaving, problems, run };
}

export type LotAction = {
  attempt: (work: () => Promise<void>) => Promise<boolean>;
  isSaving: () => boolean;
  problems: () => readonly string[];
  run: (call: () => Promise<LotPageView>) => Promise<boolean>;
};
