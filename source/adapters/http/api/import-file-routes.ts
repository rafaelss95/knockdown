import type { ApiContext, ApiHandler } from '#source/adapters/http/api/api-context.ts';
import type { Route } from '#source/adapters/http/router.ts';
import type { KeptImportFileView } from '#source/contract/api.ts';
import { parameter } from '#source/adapters/http/api/api-context.ts';
import { fileResponse, HttpStatus, jsonResponse } from '#source/adapters/http/responses.ts';
import { HttpMethod } from '#source/adapters/http/router.ts';
import { importFile, keepImportFile } from '#source/application/import-files.ts';

const routes: readonly Route<ApiHandler>[] = [
  { handler: keep, method: HttpMethod.POST, pattern: '/api/groups/:groupId/import-files' },
  {
    handler: download,
    method: HttpMethod.GET,
    pattern: '/api/groups/:groupId/import-files/:fileId',
  },
];

export function importFileRoutes(): readonly Route<ApiHandler>[] {
  return routes;
}

async function keep(context: ApiContext): Promise<Response> {
  const view: KeptImportFileView = {
    fileId: await keepImportFile(context.ports, context.actor, parameter(context, 'groupId'), {
      content: new Uint8Array(await context.request.arrayBuffer()),
      fileName: context.url.searchParams.get('name') ?? '',
    }),
  };
  return jsonResponse(view, HttpStatus.CREATED);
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
