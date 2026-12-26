export function required<T>(value: T | null | undefined): T {
  if (value == null) {
    throw new MissingValueError();
  }
  return value;
}

class MissingValueError extends Error {
  constructor() {
    super('The test needs a value that is missing.');
    this.name = 'MissingValueError';
  }
}
