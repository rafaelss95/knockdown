import type { DisplayNameRequest, PersonView } from '#source/contract/api';
import { callApi } from '#source/client/api/transport';
import { endpoints } from '#source/contract/endpoints';

export async function renameMe(request: DisplayNameRequest): Promise<PersonView> {
  return callApi(endpoints.renameMe, { body: request, parameters: {} });
}
