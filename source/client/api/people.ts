import type { DisplayNameRequest, PersonView } from '#source/contract/api.ts';
import { callApi } from '#source/client/api/transport.ts';
import { endpoints } from '#source/contract/endpoints.ts';

export async function renameMe(request: DisplayNameRequest): Promise<PersonView> {
  return callApi(endpoints.renameMe, { body: request, parameters: {} });
}
