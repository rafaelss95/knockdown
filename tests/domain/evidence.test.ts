import { expect, test } from 'vitest';
import { EvidenceClass, EvidenceProblem, evidenceProblem } from '#source/domain/evidence.ts';

test('requires a source to confirm a value', () => {
  expect(evidenceProblem({ evidenceClass: EvidenceClass.CONFIRMED, source: ' ' })).toBe(
    EvidenceProblem.CONFIRMATION_WITHOUT_SOURCE,
  );
  expect(
    evidenceProblem({ evidenceClass: EvidenceClass.CONFIRMED, source: 'https://example.test' }),
  ).toBeNull();
  expect(evidenceProblem({ evidenceClass: EvidenceClass.HYPOTHESIS, source: '' })).toBeNull();
});
