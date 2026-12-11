import { expect, test } from 'vitest';
import { problemText, problemTexts } from '#source/client/copy.ts';
import { ApiProblem } from '#source/contract/api.ts';
import { BidProblem } from '#source/domain/bid.ts';
import { ComparableProblem } from '#source/domain/comparable.ts';
import { DebtProblem } from '#source/domain/debt.ts';
import { VoteProblem } from '#source/domain/decision.ts';
import { EvidenceProblem } from '#source/domain/evidence.ts';
import { GroupSettingsProblem } from '#source/domain/group.ts';
import { InvitationProblem } from '#source/domain/invitation.ts';
import { FieldProblem } from '#source/domain/lot-evidence.ts';
import { SelectionProblem } from '#source/domain/lot-selection.ts';
import { ManualMoveProblem } from '#source/domain/pipeline.ts';
import { ReviewProblem } from '#source/domain/review.ts';
import { SaleTermsProblem } from '#source/domain/sale-terms.ts';
import { repositoryRoot } from '#tests/repository-root.ts';

const { readdirSync, readFileSync } = process.getBuiltinModule('node:fs');
const { join } = process.getBuiltinModule('node:path');
const codePatterns = [
  /new ValidationError\(\[["']([a-z-]+)["']\]\)/gu,
  /problems\.push\(["']([a-z-]+)["']\)/gu,
  /new FormError\(\[["']([a-z-]+)["']\]\)/gu,
] as const;

function writtenCodes(): string[] {
  const folder = join(repositoryRoot(), 'source');
  const codes: string[] = [];
  for (const name of readdirSync(folder, { encoding: 'utf8', recursive: true })) {
    if (!name.endsWith('.ts') && !name.endsWith('.tsx')) {
      continue;
    }
    const text = readFileSync(join(folder, name), 'utf8');
    for (const pattern of codePatterns) {
      for (const [, code] of text.matchAll(pattern)) {
        codes.push(code ?? '');
      }
    }
  }
  return codes;
}

test('explains every problem the domain and the API can report', () => {
  const problems = [
    ApiProblem,
    BidProblem,
    ComparableProblem,
    DebtProblem,
    EvidenceProblem,
    FieldProblem,
    GroupSettingsProblem,
    InvitationProblem,
    ManualMoveProblem,
    ReviewProblem,
    SaleTermsProblem,
    SelectionProblem,
    VoteProblem,
  ].flatMap((members) => Object.values(members));
  expect(problems.filter((problem) => problemTexts[problem] == null)).toEqual([]);
});

test('explains every problem code written in the source', () => {
  const codes = writtenCodes();
  expect(codes).toContain('state');
  expect(codes.filter((code) => problemTexts[code] == null)).toEqual([]);
});

test('names the part of the form when a problem has no text', () => {
  expect(problemText('name')).toBe('Digite um nome.');
  expect(problemText('mystery')).toBe('Confira esta parte do formulário: mystery');
});
