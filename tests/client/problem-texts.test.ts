import { expect, test } from 'vitest';
import { problemText, problemTexts } from '#source/client/copy';
import { ApiProblem } from '#source/contract/api';
import { BidProblem } from '#source/domain/bid';
import { ComparableProblem } from '#source/domain/comparable';
import { DebtProblem } from '#source/domain/debt';
import { VoteProblem } from '#source/domain/decision';
import { EvidenceProblem } from '#source/domain/evidence';
import { GroupSettingsProblem } from '#source/domain/group';
import { InvitationProblem } from '#source/domain/invitation';
import { FieldProblem } from '#source/domain/lot-evidence';
import { SelectionProblem } from '#source/domain/lot-selection';
import { ManualMoveProblem } from '#source/domain/pipeline';
import { ReviewProblem } from '#source/domain/review';
import { SaleTermsProblem } from '#source/domain/sale-terms';
import { repositoryRoot } from '#tests/repository-root';

const { readdirSync, readFileSync } = process.getBuiltinModule('node:fs');
const nodePath = process.getBuiltinModule('node:path');
const codePatterns = [
  /new ValidationError\(\[["']([a-z-]+)["']\]\)/gu,
  /problems\.push\(["']([a-z-]+)["']\)/gu,
  /new FormError\(\[["']([a-z-]+)["']\]\)/gu,
] as const;

function writtenCodes(): string[] {
  const folder = nodePath.join(repositoryRoot(), 'source');
  const codes: string[] = [];
  for (const name of readdirSync(folder, { encoding: 'utf8', recursive: true })) {
    if (!name.endsWith('.ts') && !name.endsWith('.tsx')) {
      continue;
    }
    const text = readFileSync(nodePath.join(folder, name), 'utf8');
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
  ].flatMap((members: Readonly<Record<string, string>>) => Object.values(members));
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
