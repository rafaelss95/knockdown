import { expect, test, vi } from 'vitest';
import {
  listingPageSource,
  pageText,
  unreachableListingPages,
} from '#source/adapters/listing/listing-page';

const PAGE = [
  '<html><head><meta property="og:title" content="Lance Inicial R$720.000,00">',
  '<style>.x{}</style><script>var a = "Valor de Avaliação: R$1,00";</script></head>',
  '<body><h1>LOTE 001</h1><h6>Valor de Avaliação:</h6> R&#36;1.200.000,00',
  '<p>Cidade: <b>Cidade Exemplo/TO</b>&nbsp;&amp; arredores &#x41;&unknown;</p></body></html>',
].join('');

test('turns a page into lines of text, with its meta tags and without scripts', () => {
  const text = pageText(PAGE);
  expect(text).toContain('Lance Inicial R$720.000,00');
  expect(text).toContain('Valor de Avaliação:\nR$1.200.000,00');
  expect(text).toContain('Cidade: Cidade Exemplo/TO & arredores A&unknown;');
  expect(text).not.toContain('R$1,00');
});

test('reads a page through fetch and gives up on errors and refusals', async () => {
  const fetcher = vi.fn<typeof fetch>(async () => new Response(PAGE));
  await expect(listingPageSource(fetcher).text('https://example.test/item')).resolves.toContain(
    'Cidade Exemplo/TO',
  );
  const refused = vi.fn<typeof fetch>(async () => new Response('', { status: 403 }));
  await expect(listingPageSource(refused).text('https://example.test/item')).resolves.toBeNull();
  const broken = vi.fn<typeof fetch>(async () => {
    throw new TypeError('offline');
  });
  await expect(listingPageSource(broken).text('https://example.test/item')).resolves.toBeNull();
  await expect(unreachableListingPages().text('https://example.test')).resolves.toBeNull();
});
