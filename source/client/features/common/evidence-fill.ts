import { FillLevel } from '#source/client/design-system/fill-mark';
import { EvidenceClass } from '#source/domain/evidence';

export function evidenceFill(evidenceClass: EvidenceClass): FillLevel {
  switch (evidenceClass) {
    case EvidenceClass.CONFIRMED:
      return FillLevel.FULL;
    case EvidenceClass.HYPOTHESIS:
      return FillLevel.HALF;
    case EvidenceClass.MISSING:
      return FillLevel.EMPTY;
    case EvidenceClass.REPORTED:
      return FillLevel.HALF;
  }
}
