import { saveLocally } from '#source/client/design-system/save-locally';

const ONBOARDING_STORAGE_KEY = 'onboarding';
const FINISHED = 'finished';

export function hasFinishedOnboarding(): boolean {
  try {
    return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) === FINISHED;
  } catch {
    return true;
  }
}

export function finishOnboarding(): boolean {
  return saveLocally(ONBOARDING_STORAGE_KEY, FINISHED);
}

export function restartOnboarding(): boolean {
  try {
    window.localStorage.removeItem(ONBOARDING_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
