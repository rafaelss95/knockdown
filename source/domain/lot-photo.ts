import type { InferOutput } from 'valibot';
import { enum_, object, string } from 'valibot';
import type { Lot } from '#source/domain/lot';
import { LotSource } from '#source/domain/lot';

const FIRST_CAIXA_PHOTO_NUMBER = 21;
const MAXIMUM_PHOTO_COUNT = 20;
const CAIXA_PHOTO_PATTERN = new RegExp(
  String.raw`^(?<series>https://venda-imoveis\.caixa\.gov\.br/fotos/F\d+)${String(FIRST_CAIXA_PHOTO_NUMBER)}\.jpg$`,
  'u',
);

export function lotPhotos(lot: Lot, readAt: string): ReadonlyArray<LotPhoto> {
  const link = lot.photoLink?.trim() ?? '';
  if (link.length === 0) {
    return [];
  }
  return [{ link, readAt, source: lot.source }];
}

export function photoCandidates(lot: Lot, readAt: string): ReadonlyArray<LotPhoto> {
  const series = CAIXA_PHOTO_PATTERN.exec(lot.photoLink?.trim() ?? '')?.groups?.series;
  if (lot.source !== LotSource.CAIXA || series == null) {
    return [];
  }
  return Array.from({ length: MAXIMUM_PHOTO_COUNT - 1 }, (_item, offset) => ({
    link: `${series}${String(FIRST_CAIXA_PHOTO_NUMBER + offset + 1)}.jpg`,
    readAt,
    source: lot.source,
  }));
}

export const lotPhotoSchema = object({
  link: string(),
  readAt: string(),
  source: enum_(LotSource),
});

export type LotPhoto = InferOutput<typeof lotPhotoSchema>;
