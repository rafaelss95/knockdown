import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { caixaListProbe, unreachableListProbe } from '#source/adapters/caixa/caixa-download.ts';
import { HttpStatus } from '#source/adapters/http/responses.ts';
import { repositoryRoot } from '#tests/repository-root.ts';

const REFUSED_STATUS = 403;

function listBytes(): Blob {
  return new Blob([readFileSync(join(repositoryRoot(), 'tests', 'fixtures', 'caixa-list-se.csv'))]);
}

test('finds the list header in the first bytes of the download', async () => {
  const requested: string[] = [];
  const probe = caixaListProbe(async (input) => {
    requested.push(String(input));
    return new Response(listBytes());
  });
  await expect(probe.check('SE')).resolves.toEqual({ isAvailable: true, status: HttpStatus.OK });
  expect(requested).toEqual(['https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_SE.csv']);
});

test('reports a refusal, a page that is not the list, and a network failure', async () => {
  const refused = caixaListProbe(async () => new Response('', { status: REFUSED_STATUS }));
  const challenge = caixaListProbe(async () => new Response('<html>captcha</html>'));
  const offline = caixaListProbe(async () => {
    throw new TypeError('network');
  });
  await expect(refused.check('SE')).resolves.toEqual({
    isAvailable: false,
    status: REFUSED_STATUS,
  });
  await expect(challenge.check('SE')).resolves.toEqual({
    isAvailable: false,
    status: HttpStatus.OK,
  });
  await expect(offline.check('SE')).resolves.toEqual({ isAvailable: false, status: 0 });
  await expect(unreachableListProbe().check('SE')).resolves.toEqual({
    isAvailable: false,
    status: 0,
  });
});
