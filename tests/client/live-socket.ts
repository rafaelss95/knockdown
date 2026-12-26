const openSockets: FakeSocket[] = [];

export class FakeSocket extends EventTarget {
  readonly address: string;

  constructor(address: string) {
    super();
    this.address = address;
    openSockets.push(this);
  }

  close(): void {
    openSockets.splice(openSockets.indexOf(this), 1);
  }

  receive(message: string): void {
    this.dispatchEvent(new MessageEvent('message', { data: message }));
  }
}

export function liveSockets(): ReadonlyArray<FakeSocket> {
  return openSockets;
}
