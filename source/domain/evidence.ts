export enum EvidenceClass {
  CONFIRMED = "confirmed",
  HYPOTHESIS = "hypothesis",
  MISSING = "missing",
  REPORTED = "reported",
}

export enum EvidenceProblem {
  CONFIRMATION_WITHOUT_SOURCE = "confirmation-without-source",
}

export function evidenceProblem(evidence: Evidence): EvidenceProblem | null {
  if (evidence.evidenceClass === EvidenceClass.CONFIRMED && evidence.source.trim().length === 0) {
    return EvidenceProblem.CONFIRMATION_WITHOUT_SOURCE;
  }
  return null;
}

export type Evidence = {
  evidenceClass: EvidenceClass;
  source: string;
};
