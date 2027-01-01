import type { ApiContext } from '#source/adapters/http/api/api-context';
import type { ImportHistoryView, ImportResultView } from '#source/contract/api';
import { readCaixaRows } from '#source/adapters/caixa/caixa-list';
import { parameter } from '#source/adapters/http/api/api-context';
import { boundedText } from '#source/adapters/http/api/bounded-body';
import { jsonValue } from '#source/adapters/http/api/json-body';
import { finishedListFromJson, listPartFrom, partResult } from '#source/adapters/http/list-parts';
import { jsonResponse } from '#source/adapters/http/responses';
import { importHistory } from '#source/application/import-history';
import { finishListImport, importListPart } from '#source/application/list-import';
import { bodyOf } from '#source/contract/request-body';

const MAXIMUM_PART_BYTE_COUNT = 2_000_000;

export async function imports(context: ApiContext): Promise<Response> {
  const view: ImportHistoryView = await importHistory(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
  );
  return jsonResponse(view);
}

export async function importPart(context: ApiContext): Promise<Response> {
  const part = listPartFrom(await boundedText(context.request, MAXIMUM_PART_BYTE_COUNT));
  const list = readCaixaRows(part.headLines, part.lines, part.firstLineNumber);
  const summary = await importListPart(
    context.ports,
    context.actor,
    parameter(context, 'groupId'),
    { lots: list.lots, origin: part.origin },
  );
  return jsonResponse(partResult(list, summary));
}

export async function finishImport(context: ApiContext): Promise<Response> {
  const { rejectedRows, report } = finishedListFromJson(bodyOf(await jsonValue(context.request)));
  const view: ImportResultView = {
    rejectedRows,
    summary: await finishListImport(
      context.ports,
      context.actor,
      parameter(context, 'groupId'),
      report,
    ),
  };
  return jsonResponse(view);
}
