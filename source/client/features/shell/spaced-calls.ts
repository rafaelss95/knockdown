export function spacedCalls(work: () => void, spacingInMilliseconds: number): SpacedCalls {
  let timer: number | null = null;
  let isCallWaiting = false;
  const call = (): void => {
    if (timer != null) {
      isCallWaiting = true;
      return;
    }
    work();
    timer = window.setTimeout(() => {
      timer = null;
      if (isCallWaiting) {
        isCallWaiting = false;
        call();
      }
    }, spacingInMilliseconds);
  };
  return {
    call,
    stop: () => {
      if (timer != null) {
        window.clearTimeout(timer);
      }
    },
  };
}

type SpacedCalls = { call: () => void; stop: () => void };
