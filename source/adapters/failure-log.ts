export function logFailure(failure: unknown): void {
  console.error(failure);
}

export function logFailureEvent(event: string, details: FailureDetails): void {
  logFailure(JSON.stringify({ event, ...details }));
}

type FailureDetails = Readonly<Record<string, string>>;
