import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { caixaListProbe } from '#source/adapters/caixa/caixa-download';
import { HttpResponseStatus } from '#source/adapters/http/responses';
import { repositoryRoot } from '#tests/repository-root';
import { requestAddress } from '#tests/support/request-address';

const REFUSED_STATUS = 403;

function listBytes(): Blob {
  const listPath = join(repositoryRoot(), 'tests', 'fixtures', 'caixa-list-to.csv');
  return new Blob([readFileSync(listPath)]);
}

test('finds the list header in the first bytes of the download', async () => {
  const requested: string[] = [];
  const probe = caixaListProbe((input) => {
    requested.push(requestAddress(input));
    return Promise.resolve(new Response(listBytes()));
  });
  await expect(probe.check('TO')).resolves.toStrictEqual({
    httpStatus: HttpResponseStatus.OK,
    isAvailable: true,
  });
  expect(requested).toStrictEqual([
    'https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_TO.csv',
  ]);
});

test('reports a refusal, a page that is not the list, and a network failure', async () => {
  const refused = caixaListProbe(() =>
    Promise.resolve(new Response('', { status: REFUSED_STATUS })),
  );
  const challenge = caixaListProbe(() => Promise.resolve(new Response('<html>captcha</html>')));
  const offline = caixaListProbe(() => Promise.reject(new TypeError('Network.')));
  await expect(refused.check('TO')).resolves.toStrictEqual({
    httpStatus: REFUSED_STATUS,
    isAvailable: false,
  });
  await expect(challenge.check('TO')).resolves.toStrictEqual({
    httpStatus: HttpResponseStatus.OK,
    isAvailable: false,
  });
  await expect(offline.check('TO')).resolves.toStrictEqual({ httpStatus: 0, isAvailable: false });
});
