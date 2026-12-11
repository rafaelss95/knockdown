import { FillLevel } from '#source/client/design-system/fill-mark.tsx';
import { EvidenceClass } from '#source/domain/evidence.ts';

export function evidenceFill(evidenceClass: EvidenceClass): FillLevel {
  switch (evidenceClass) {
    case EvidenceClass.CONFIRMED:
      return FillLevel.FULL;
    case EvidenceClass.HYPOTHESIS:
    case EvidenceClass.REPORTED:
      return FillLevel.HALF;
    case EvidenceClass.MISSING:
      return FillLevel.EMPTY;
  }
}
