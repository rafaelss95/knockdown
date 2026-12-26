import { decisionSubjectLabel } from '#source/client/texts/group-labels';
import { lotNumberText } from '#source/client/texts/sentences';
import { DecisionOutcome, DecisionSubject } from '#source/domain/decision';

export function ceilingProposalText(amount: string): string {
  return `Teto de lance de ${amount}`;
}

export function approvedCeilingText(amount: string, date: string): string {
  return `Teto de ${amount} aprovado em ${date} · número congelado`;
}

export function ceilingVoteText(amount: string): string {
  return `Votar no teto de ${amount}`;
}

export function groupDecisionTitle(
  subject: DecisionSubject,
  lotIdentifier: string,
  amount: string,
): string {
  const lot = lotNumberText(lotIdentifier).toLocaleLowerCase('pt-BR');
  if (subject === DecisionSubject.SET_CEILING && amount.length > 0) {
    return `Teto de lance de ${amount} · ${lot}`;
  }
  return `${decisionSubjectLabel(subject)} · ${lot}`;
}

export function voteNamesText(
  forNames: ReadonlyArray<string>,
  againstNames: ReadonlyArray<string>,
  waitingNames: ReadonlyArray<string>,
): string {
  return [
    forNames.map((name) => `${name} sim`),
    againstNames.map((name) => `${name} não`),
    waitingNames.map((name) => `${name} ainda não votou`),
  ]
    .flat()
    .join(' · ');
}

function approvedText(subject: DecisionSubject, date: string): string {
  switch (subject) {
    case DecisionSubject.ACCEPT_OFFER:
    case DecisionSubject.ENTER_AUCTION:
    case DecisionSubject.RENOVATION_OVER_BUDGET:
      return `aprovado em ${date}`;
    case DecisionSubject.SET_CEILING:
      return `aprovado em ${date} · número congelado`;
    case DecisionSubject.TRIAGE:
      return `aprovado em ${date}`;
  }
}

export function decisionOutcomeText(
  outcome: DecisionOutcome,
  subject: DecisionSubject,
  date: string,
  waitingNames: ReadonlyArray<string>,
): string {
  switch (outcome) {
    case DecisionOutcome.APPROVED:
      return approvedText(subject, date);
    case DecisionOutcome.OPEN:
      return waitingNames.length === 0 ? 'aberto' : `aberto: falta ${waitingNames.join(', ')}`;
    case DecisionOutcome.REJECTED:
      return `rejeitado em ${date}`;
  }
}

export function decisionRuleText(rule: string): string {
  return `regra: ${rule.toLowerCase()}`;
}
