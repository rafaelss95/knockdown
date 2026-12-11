import { expect, test } from 'vitest';
import { caixaPhotoSource, unreachablePhotos } from '#source/adapters/caixa/caixa-photo';

const PHOTO_LINK = 'https://venda-imoveis.caixa.gov.br/fotos/F844441140484021.jpg';
const REFUSED_STATUS = 403;
const PHOTO_BYTES = new TextEncoder().encode('photo');

test('downloads a CAIXA photo through the Worker', async () => {
  const requested: string[] = [];
  const source = caixaPhotoSource(async (input) => {
    requested.push(String(input));
    return new Response(PHOTO_BYTES, { headers: { 'Content-Type': 'image/jpeg' } });
  });
  await expect(source.download(PHOTO_LINK)).resolves.toEqual({
    content: PHOTO_BYTES,
    contentType: 'image/jpeg',
  });
  expect(requested).toEqual([PHOTO_LINK]);
});

test('refuses other hosts and answers nothing when CAIXA refuses or sends no image', async () => {
  const requested: string[] = [];
  const source = caixaPhotoSource(async (input) => {
    requested.push(String(input));
    return new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } });
  });
  await expect(source.download('https://example.test/photo.jpg')).resolves.toBeNull();
  await expect(
    source.download('http://venda-imoveis.caixa.gov.br/fotos/a.jpg'),
  ).resolves.toBeNull();
  await expect(source.download('not a link')).resolves.toBeNull();
  expect(requested).toEqual([]);
  await expect(source.download(PHOTO_LINK)).resolves.toBeNull();
  const refused = caixaPhotoSource(async () => new Response('', { status: REFUSED_STATUS }));
  await expect(refused.download(PHOTO_LINK)).resolves.toBeNull();
  const offline = caixaPhotoSource(async () => {
    throw new TypeError('offline');
  });
  await expect(offline.download(PHOTO_LINK)).resolves.toBeNull();
  await expect(unreachablePhotos().download(PHOTO_LINK)).resolves.toBeNull();
});
