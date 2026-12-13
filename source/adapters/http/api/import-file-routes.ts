import type { ApiContext, ApiHandler } from '#source/adapters/http/api/api-context';
import type { Route } from '#source/adapters/http/router';
import type { KeptImportFileView } from '#source/contract/api';
import { parameter } from '#source/adapters/http/api/api-context';
import { boundedBytes } from '#source/adapters/http/api/bounded-body';
import { fileResponse, HttpResponseStatus, jsonResponse } from '#source/adapters/http/responses';
import { route } from '#source/adapters/http/router';
import { importFile, keepImportFile } from '#source/application/import-files';
import { endpoints } from '#source/contract/endpoints';

const MAXIMUM_UPLOAD_BYTE_COUNT = 1_500_000;
const routes: readonly Route<ApiHandler>[] = [
  route(endpoints.keepImportFile, keep),
  route(endpoints.importFile, download),
];

export function importFileRoutes(): readonly Route<ApiHandler>[] {
  return routes;
}

async function keep(context: ApiContext): Promise<Response> {
  const view: KeptImportFileView = {
    fileId: await keepImportFile(context.ports, context.actor, parameter(context, 'groupId'), {
      content: await boundedBytes(context.request, MAXIMUM_UPLOAD_BYTE_COUNT),
      fileName: context.url.searchParams.get('name') ?? '',
    }),
  };
  return jsonResponse(view, HttpResponseStatus.CREATED);
}

async function download(context: ApiContext): Promise<Response> {
  const file = await importFile(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
    parameter(context, 'fileId'),
  );
  const compressed = new Response(file.content).body ?? new ReadableStream();
  return fileResponse(compressed.pipeThrough(new DecompressionStream('gzip')), file.fileName);
}
