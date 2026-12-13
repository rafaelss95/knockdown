import { expect, test, vi } from 'vitest';
import {
  isPublicAddress,
  listingPageSource,
  pageText,
  unreachableListingPages,
} from '#source/adapters/listing/listing-page';

const HUGE_PAGE_LENGTH = 3_000_000;
const MAXIMUM_PAGE_LENGTH = 400_000;
const MOVED_STATUS = 302;
const PRIVATE_ADDRESSES = [
  'ftp://example.test/item',
  'http://10.0.0.1/admin',
  'http://127.1/admin',
  'http://2130706433/admin',
  'http://[::1]/admin',
  'http://0x7f.0.0.1/admin',
  'http://intranet/admin',
  'http://printer.local/admin',
  'http://service.internal/admin',
  'https://example.test:8443/item',
  'https://user@example.test/item',
] as const;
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
  const fetcher = vi.fn<typeof fetch>(async () => htmlResponse(PAGE));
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

test('follows a redirect only to a public address and reads only a page', async () => {
  const redirected = vi.fn<typeof fetch>(async (address) =>
    typeof address === 'string' && address.endsWith('/old')
      ? new Response(null, { headers: { Location: '/item' }, status: MOVED_STATUS })
      : htmlResponse(PAGE),
  );
  await expect(listingPageSource(redirected).text('https://example.test/old')).resolves.toContain(
    'Cidade Exemplo/TO',
  );
  for (const location of PRIVATE_ADDRESSES) {
    const inward = vi.fn<typeof fetch>(
      async () => new Response(null, { headers: { Location: location }, status: MOVED_STATUS }),
    );
    await expect(listingPageSource(inward).text('https://example.test/old')).resolves.toBeNull();
    expect(inward).toHaveBeenCalledOnce();
  }
  const image = vi.fn<typeof fetch>(
    async () => new Response(PAGE, { headers: { 'Content-Type': 'image/png' } }),
  );
  await expect(listingPageSource(image).text('https://example.test/item')).resolves.toBeNull();
});

test('stops reading a page past its maximum size', async () => {
  const huge = vi.fn<typeof fetch>(async () =>
    htmlResponse(`<p>${'a'.repeat(HUGE_PAGE_LENGTH)}</p>`),
  );
  const text = await listingPageSource(huge).text('https://example.test/item');
  expect(text?.length).toBeLessThanOrEqual(MAXIMUM_PAGE_LENGTH);
});

test('treats only public web addresses on the default port as public', () => {
  expect(isPublicAddress('https://example.test/item')).toBe(true);
  for (const address of PRIVATE_ADDRESSES) {
    expect({ address, isPublic: isPublicAddress(address) }).toEqual({ address, isPublic: false });
  }
});

function htmlResponse(body: string): Response {
  return new Response(body, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
