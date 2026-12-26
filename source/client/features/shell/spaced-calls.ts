export function spacedCalls(work: () => void, spacingInMilliseconds: number): SpacedCalls {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let isCallWaiting = false;
  const call = (): void => {
    if (timer != null) {
      isCallWaiting = true;
      return;
    }
    work();
    timer = setTimeout(() => {
      timer = null;
      if (isCallWaiting) {
        isCallWaiting = false;
        call();
      }
    }, spacingInMilliseconds);
  };
  return {
    call,
    stop: (): void => {
      if (timer != null) {
        clearTimeout(timer);
      }
    },
  };
}

type SpacedCalls = { call: () => void; stop: () => void };
