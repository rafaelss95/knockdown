import type { DisplayNameRequest, PersonView } from '#source/contract/api.ts';
import { postJson } from '#source/client/api/transport.ts';

export async function renameMe(request: DisplayNameRequest): Promise<PersonView> {
  return postJson<PersonView>('/api/me/name', request);
}
