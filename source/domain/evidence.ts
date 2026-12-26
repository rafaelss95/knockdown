import type { InferOutput } from 'valibot';
import { enum_, object, string } from 'valibot';

export enum EvidenceClass {
  CONFIRMED = 'confirmed',
  HYPOTHESIS = 'hypothesis',
  MISSING = 'missing',
  REPORTED = 'reported',
}

export enum EvidenceProblem {
  CONFIRMATION_WITHOUT_SOURCE = 'confirmation-without-source',
}

export function isMissing(evidenceClass: EvidenceClass): boolean {
  switch (evidenceClass) {
    case EvidenceClass.CONFIRMED:
    case EvidenceClass.HYPOTHESIS:
      return false;
    case EvidenceClass.MISSING:
      return true;
    case EvidenceClass.REPORTED:
      return false;
  }
}

export function evidenceProblem(evidence: Evidence): EvidenceProblem | null {
  if (evidence.evidenceClass === EvidenceClass.CONFIRMED && evidence.source.trim().length === 0) {
    return EvidenceProblem.CONFIRMATION_WITHOUT_SOURCE;
  }
  return null;
}

export const evidenceSchema = object({ evidenceClass: enum_(EvidenceClass), source: string() });

export type Evidence = InferOutput<typeof evidenceSchema>;
