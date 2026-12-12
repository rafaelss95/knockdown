export function requestAddress(input: Request | URL | string): string {
  return input instanceof Request ? input.url : String(input);
}
