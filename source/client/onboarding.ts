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
  try {
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, FINISHED);
    return true;
  } catch {
    return false;
  }
}
