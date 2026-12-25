import type { ProfessionalReview } from '#source/domain/review';
import { ChecklistItem } from '#source/domain/diligence';
import { Profession } from '#source/domain/review';

export function lawyerReview(overrides: Partial<ProfessionalReview> = {}): ProfessionalReview {
  return {
    profession: Profession.LAWYER,
    professionalName: 'Ana Souza',
    registrationNumber: 'OAB/TO 1234',
    reviewedOn: '2026-12-08',
    scope: 'Read the notice and the property record.',
    subjects: [ChecklistItem.LIENS],
    ...overrides,
  };
}
