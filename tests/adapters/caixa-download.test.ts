import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { caixaListProbe, unreachableListProbe } from '#source/adapters/caixa/caixa-download';
import { HttpResponseStatus } from '#source/adapters/http/responses';
import { repositoryRoot } from '#tests/repository-root';
import { requestAddress } from '#tests/support/request-address';

const REFUSED_STATUS = 403;

function listBytes(): Blob {
  return new Blob([readFileSync(join(repositoryRoot(), 'tests', 'fixtures', 'caixa-list-to.csv'))]);
}

test('finds the list header in the first bytes of the download', async () => {
  const requested: string[] = [];
  const probe = caixaListProbe(async (input) => {
    requested.push(requestAddress(input));
    return new Response(listBytes());
  });
  await expect(probe.check('TO')).resolves.toEqual({
    httpStatus: HttpResponseStatus.OK,
    isAvailable: true,
  });
  expect(requested).toEqual(['https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_TO.csv']);
});

test('reports a refusal, a page that is not the list, and a network failure', async () => {
  const refused = caixaListProbe(async () => new Response('', { status: REFUSED_STATUS }));
  const challenge = caixaListProbe(async () => new Response('<html>captcha</html>'));
  const offline = caixaListProbe(async () => {
    throw new TypeError('network');
  });
  await expect(refused.check('TO')).resolves.toEqual({
    httpStatus: REFUSED_STATUS,
    isAvailable: false,
  });
  await expect(challenge.check('TO')).resolves.toEqual({
    httpStatus: HttpResponseStatus.OK,
    isAvailable: false,
  });
  await expect(offline.check('TO')).resolves.toEqual({ httpStatus: 0, isAvailable: false });
  await expect(unreachableListProbe().check('TO')).resolves.toEqual({
    httpStatus: 0,
    isAvailable: false,
  });
});
