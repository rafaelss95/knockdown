import type { Lot, LotSource } from '#source/domain/lot.ts';

export function lotPhotos(lot: Lot, readAt: string): readonly LotPhoto[] {
  const link = lot.photoLink?.trim() ?? '';
  if (link.length === 0) {
    return [];
  }
  return [{ link, readAt, source: lot.source }];
}

export type LotPhoto = {
  link: string;
  readAt: string;
  source: LotSource;
};
