import type { LotAnalysis } from '#source/contract/shared';
import type { Lot } from '#source/domain/lot';
import type { UpcomingStage } from '#source/domain/sale-terms';
import { dayCountText, propertyKindLabel, stageLabel } from '#source/client/copy';
import { formatArea, formatShortDate } from '#source/client/format';
import { EvidenceClass } from '#source/domain/evidence';

export function lotHeadline(lot: Lot): string {
  const area = formatArea(lot.privateAreaInSquareDecimeters);
  const kind = propertyKindLabel(lot.kind);
  return area.length === 0 ? kind : `${kind} ${area}`;
}

export function lotPlace(lot: Lot): string {
  const place = [lot.neighborhood, lot.city ?? ''].filter((part) => part.length > 0).join(', ');
  return place.length === 0 ? lot.state : `${place} · ${lot.state}`;
}

export function confirmedFieldCount(analysis: LotAnalysis): number {
  return analysis.fields.filter(
    (field) => field.current?.evidence.evidenceClass === EvidenceClass.CONFIRMED,
  ).length;
}

export function stageLine(stage: UpcomingStage): string {
  return `${stageLabel(stage.stageNumber)} · ${formatShortDate(stage.startsOn)} · ${dayCountText(stage.dayCount)}`;
}
