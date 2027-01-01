import type { Digest } from '#source/application/stored-records';
import { midnightOf } from '#source/domain/calendar';
import { Verdict } from '#source/domain/verdict';

const LISTED_LOT_COUNT = 5;
const CENTS_PER_REAL = 100;
const BASIS_POINTS_PER_PERCENT = 100;
const FRACTION_DIGIT_COUNT = 2;

export function digestSubject(groupName: string, digest: Digest): string {
  const count = digest.worthwhileLots.length;
  const lots = count === 1 ? '1 lote vale a pena' : `${String(count)} lotes valem a pena`;
  return `Knockdown · ${groupName}: ${lots}`;
}

export function digestText(digest: Digest, applicationUrl: string): string {
  const moneyFormat = new Intl.NumberFormat('pt-BR', { currency: 'BRL', style: 'currency' });
  const percentFormat = new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: FRACTION_DIGIT_COUNT,
    minimumFractionDigits: FRACTION_DIGIT_COUNT,
  });
  const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeZone: 'UTC' });
  const money = (amountInCents: number | null): string =>
    amountInCents == null ? 'sem valor' : moneyFormat.format(amountInCents / CENTS_PER_REAL);
  const percent = (basisPoints: number | null): string =>
    basisPoints == null
      ? 'sem valor'
      : `${percentFormat.format(basisPoints / BASIS_POINTS_PER_PERCENT)}%`;
  const lines = ['Resumo de hoje, pelas premissas do grupo.', ''];
  if (digest.worthwhileLots.length > 0) {
    lines.push('Valem a pena:');
    for (const lot of digest.worthwhileLots.slice(0, LISTED_LOT_COUNT)) {
      lines.push(
        `- ${lot.address}${lot.city == null ? '' : `, ${lot.city}`}: retorno de ${percent(lot.returnOnTotalCostInBasisPoints)} no lance de ${money(lot.bidInCents)}, lance máximo para a meta ${money(lot.maximumBidInCents)}${lot.laterStageNumber == null ? '' : ` (só na praça ${String(lot.laterStageNumber)})`}`,
        `  ${applicationUrl}/opportunities/${lot.opportunityId}`,
      );
    }
    lines.push('');
  }
  if (digest.belowTargetCount > 0) {
    lines.push(`Abaixo da meta: ${String(digest.belowTargetCount)}`, '');
  }
  if (digest.auctions.length > 0) {
    lines.push('Praças nos próximos 7 dias:');
    for (const auction of digest.auctions) {
      lines.push(
        `- ${dateFormat.format(midnightOf(auction.startsOn))}${auction.startsAt == null ? '' : ` às ${auction.startsAt}`}: ${auction.address}, lance mínimo ${money(auction.bidInCents)} (${verdictText(auction.verdict)})`,
      );
    }
    lines.push('');
  }
  lines.push('É um cálculo sobre hipóteses, não uma recomendação.');
  return lines.join('\n');
}

function verdictText(verdict: Verdict): string {
  switch (verdict) {
    case Verdict.AT_RISK:
      return 'risco a avaliar';
    case Verdict.BELOW_TARGET:
      return 'abaixo da meta';
    case Verdict.INCOMPLETE:
      return 'falta dado';
    case Verdict.LOSS:
      return 'não vale';
    case Verdict.WORTHWHILE:
      return 'vale a pena';
  }
}
