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
  return { isSaving, problems, run };
}

export type LotAction = {
  isSaving: () => boolean;
  problems: () => readonly string[];
  run: (call: () => Promise<LotPageView>) => Promise<boolean>;
};
