import type { LotStatus } from '#source/domain/lot-status';
import { copy } from '#source/client/copy';
import { formatWholePercent } from '#source/client/format';
import { countedText, countForm, groupedNumber } from '#source/client/texts/counted-text';
import { lotStatusLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { DAILY_RUN_CLOCK_TIME } from '#source/domain/calendar';
import { LikelihoodReason } from '#source/domain/debt';
import { LotSource } from '#source/domain/lot';
import { RiskLevel } from '#source/domain/record-reading';
import { AUCTION_WINDOW_DAY_COUNT } from '#source/domain/sale-terms';
import { caseSettings } from '#source/domain/scenario-cases';

const CHOICE_SUMMARY_LENGTH = 26;
const nearDayTexts: ReadonlyMap<number, string> = new Map([
  [0, 'hoje'],
  [1, 'amanhã'],
]);
const stateNames: Readonly<Record<string, string>> = {
  AC: 'Acre',
  AL: 'Alagoas',
  AM: 'Amazonas',
  AP: 'Amapá',
  BA: 'Bahia',
  CE: 'Ceará',
  DF: 'Distrito Federal',
  ES: 'Espírito Santo',
  GO: 'Goiás',
  MA: 'Maranhão',
  MG: 'Minas Gerais',
  MS: 'Mato Grosso do Sul',
  MT: 'Mato Grosso',
  PA: 'Pará',
  PB: 'Paraíba',
  PE: 'Pernambuco',
  PI: 'Piauí',
  PR: 'Paraná',
  RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte',
  RO: 'Rondônia',
  RR: 'Roraima',
  RS: 'Rio Grande do Sul',
  SC: 'Santa Catarina',
  SE: 'Sergipe',
  SP: 'São Paulo',
  TO: 'Tocantins',
};

export function entryCountText(entryCount: number): string {
  return `Mostrar ${countForm(entryCount, 'o', 'os')} ${countedText(entryCount, 'registro', 'registros')}`;
}

export function hoursText(hourCount: number | null): string {
  return hourCount == null ? '' : countedText(hourCount, 'hora', 'horas');
}

export function listDownloadPendingText(states: ReadonlyArray<string>): string {
  if (states.length === 0) {
    return `Escolha os estados da busca salva, nas regras da triagem, para o Knockdown conferir todo dia às ${DAILY_RUN_CLOCK_TIME} de Brasília se a CAIXA libera a lista.`;
  }
  return `Confere todo dia às ${DAILY_RUN_CLOCK_TIME} de Brasília se a CAIXA libera a lista de ${states.join(', ')}. Depois da primeira execução, o resultado aparece aqui.`;
}

export function emptySearchTitle(searchText: string): string {
  return `Nenhum lote encontrado para "${searchText}"`;
}

export function assumedLotText(count: number): string {
  if (count === 0) {
    return 'Nenhum lote ativo usa estas premissas agora.';
  }
  return `Afeta ${countedText(count, 'lote ativo', 'lotes ativos')}.`;
}

export function lotStatusesText(statuses: ReadonlyArray<LotStatus>): string {
  return statuses.map((status: LotStatus) => lotStatusLabel(status).toLowerCase()).join(' e ');
}

export function notificationTitle(actorName: string | null, label: string): string {
  const subject = actorName ?? copy.app.productName;
  return `${subject} ${label.charAt(0).toLocaleLowerCase('pt-BR')}${label.slice(1)}`;
}

export function archivedLotText(date: string): string {
  return `Este lote está arquivado desde ${date}. Ele saiu da lista e do funil, mas nada foi apagado.`;
}

export function archivedLineText(date: string, name: string): string {
  return name.length === 0 ? `arquivado em ${date}` : `arquivado em ${date} por ${name}`;
}

export function lastModifiedText(moment: string): string {
  return `Última modificação em ${moment}`;
}

export function photoCounterText(position: number, count: number): string {
  return `${String(position)} / ${String(count)}`;
}

export function openPhotosText(count: number): string {
  return count === 1 ? 'Ampliar a foto' : `Ampliar as ${String(count)} fotos`;
}

export function photoCaptionText(source: LotSource, date: string): string {
  switch (source) {
    case LotSource.CAIXA:
      return `foto da CAIXA · lida em ${date}`;
    case LotSource.MANUAL:
      return `foto registrada à mão · em ${date}`;
  }
}

export function termsUpdatedText(date: string): string {
  return `Atualizado em ${date}.`;
}

export function onboardingWhyText(stepNumber: number): string {
  return `por que o passo ${groupedNumber(stepNumber)} importa`;
}

export function expectedFormatText(columnCount: number): string {
  return `${countedText(columnCount, 'coluna', 'colunas')} · o cabeçalho é validado antes de gravar`;
}

export function numberedText(stepNumber: number, text: string): string {
  return `${String(stepNumber)} · ${text}`;
}

export function lotsSummaryText(
  lotCount: number,
  worthwhileCount: number,
  belowTargetCount: number,
  auctionCount: number,
): string {
  return `${countedText(lotCount, 'lote', 'lotes')} · ${countedText(worthwhileCount, 'vale', 'valem')} · ${groupedNumber(belowTargetCount)} abaixo do alvo · ${countedText(auctionCount, 'leilão', 'leilões')} nos próximos ${countedText(AUCTION_WINDOW_DAY_COUNT, 'dia', 'dias')}`;
}

export function lotNumberText(identifier: string): string {
  return `Lote ${identifier}`;
}

export function confirmedCountText(confirmedCount: number, fieldCount: number): string {
  return `${String(confirmedCount)} de ${String(fieldCount)} confirmados`;
}

export function addressWithPostalCode(address: string, postalCode: string): string {
  return `${address} · CEP ${postalCode}`;
}

export function pocketBindingText(name: string, contribution: string): string {
  return `pelo bolso: ${name}, aporte máximo ${contribution}`;
}

export function stateNameOf(code: string): string {
  return stateNames[code] ?? code;
}

export function missingDataText(count: number): string {
  return countedText(count, 'dado faltando', 'dados faltando');
}

export function missingLinksText(count: number): string {
  return countedText(count, 'link faltando', 'links faltando');
}

export function answerText(isTrue: boolean | null): string {
  if (isTrue == null) {
    return copy.common.emptyCell;
  }
  return isTrue ? screenCopy.decision.answerFor : screenCopy.decision.answerAgainst;
}

export function suggestionSourceText(origin: string, quote: string): string {
  return `Veio do ${origin}: "${quote}"`;
}

export function filledFromReadingText(count: number, origin: string): string {
  return `Preenchemos ${String(count)} ${count === 1 ? 'campo' : 'campos'} com o que lemos no ${origin}. Confira e ajuste antes de salvar.`;
}

export function discardedCountText(count: number): string {
  return `${copy.funnel.discardedLots} (${String(count)})`;
}

export function discardedByText(name: string, reason: string): string {
  return reason.length === 0 ? `Movido por ${name}` : `Movido por ${name}: ${reason}`;
}

export function removeSearchText(name: string): string {
  return `Tem certeza que deseja remover a busca ${name}? Ela sai de Minhas buscas em todos os dispositivos.`;
}

export function atLeastText(count: number): string {
  return `${String(count)} ou mais`;
}

export function calculatedAtText(stage: string, price: string): string {
  return `calculado na ${stage} · mínimo ${price}`;
}

export function confirmedFieldsText(confirmedCount: number, fieldCount: number): string {
  return `${String(confirmedCount)} de ${String(fieldCount)} campos confirmados`;
}

export function sourceText(source: string): string {
  return `${copy.lot.source}: ${source}`;
}

export function saleInMonthsText(salePriceText: string, monthCount: number): string {
  return `${salePriceText} em ${String(monthCount)} meses`;
}

export function defaultPlaceholder(text: string): string {
  return `Padrão: ${text}`;
}

export function choiceSummary(labels: ReadonlyArray<string>): string {
  const [first] = labels;
  if (first == null) {
    return screenCopy.filter.anyChoice;
  }
  const joined = labels.join(', ');
  if (joined.length <= CHOICE_SUMMARY_LENGTH) {
    return joined;
  }
  return `${first} e mais ${String(labels.length - 1)}`;
}

export function stageWaitText(
  worthwhileStage: string,
  moment: string,
  nextStage: string,
  gap: string | null,
): string {
  const first = `Só vale a pena na ${worthwhileStage}, ${moment}.`;
  return gap == null
    ? first
    : `${first} Na ${nextStage}, o lance mínimo passa ${gap} do lance máximo para a meta.`;
}

export function scenarioCasesNote(): string {
  return `Otimista: venda ${formatWholePercent(caseSettings.optimisticSaleRiseInBasisPoints)} maior e ${String(caseSettings.optimisticFewerMonths)} meses a menos. Pessimista: venda ${formatWholePercent(caseSettings.pessimisticSaleDropInBasisPoints)} menor e ${String(caseSettings.pessimisticExtraMonths)} meses a mais, como num atraso na desocupação. Um lote que vale a pena e perde dinheiro no pessimista vira risco a pesar.`;
}

export function pessimisticLossText(loss: string): string {
  return `Perde ${loss} no cenário pessimista (venda ${formatWholePercent(caseSettings.pessimisticSaleDropInBasisPoints)} menor e ${String(caseSettings.pessimisticExtraMonths)} meses a mais).`;
}

const riskLevelReasons: Readonly<Record<RiskLevel, string>> = {
  [RiskLevel.HIGH]:
    'Há um alerta que pode anular a compra ou tirar a posse; só siga com o advogado.',
  [RiskLevel.LOW]:
    'Nada do que foi registrado pede cuidado especial; confira os originais antes do lance.',
  [RiskLevel.MEDIUM]:
    'Há pontos de atenção que mudam custo ou prazo; confira cada alerta antes do lance.',
};

export function riskLevelReason(level: RiskLevel): string {
  return riskLevelReasons[level];
}

const likelihoodReasonTexts: Readonly<Record<LikelihoodReason, string>> = {
  [LikelihoodReason.FOLLOWS_PROPERTY]:
    'a dívida acompanha o imóvel, e o credor pode cobrar do novo dono se o antigo não pagar',
  [LikelihoodReason.NOTICE_NAMES_BUYER]: 'o edital põe a dívida no comprador',
  [LikelihoodReason.PAID_FROM_PRICE]: 'a dívida sai do valor do lance',
  [LikelihoodReason.SELLER_PAYS]: 'o edital põe a dívida no vendedor',
  [LikelihoodReason.TAX_IN_PRICE]:
    'no leilão judicial o IPTU anterior sai do valor do lance (art. 130 do CTN)',
  [LikelihoodReason.TRANSFER_NEEDS_IT]: 'o cartório pode exigir o laudêmio quitado para registrar',
};

export function likelihoodReasonText(reason: LikelihoodReason): string {
  return likelihoodReasonTexts[reason];
}

export function comparableSummaryText(
  count: number,
  median: string,
  lowest: string,
  highest: string,
): string {
  const ads = countedText(count, 'anúncio', 'anúncios');
  return `${ads} · mediana de ${median} por m², de ${lowest} a ${highest}`;
}

export function suggestedSaleNote(discountInBasisPoints: number): string {
  return `Mediana por m² vezes a área do lote, menos ${formatWholePercent(discountInBasisPoints)} de negociação sobre o preço pedido.`;
}

export function filterCountText(count: number): string {
  return count === 0 ? screenCopy.filter.title : `${screenCopy.filter.title} · ${String(count)}`;
}

export function auctionSoonText(dayCount: number): string {
  return `Leilão em ${countedText(dayCount, 'dia', 'dias')}`;
}

export function sortText(orderLabel: string): string {
  return `${screenCopy.filter.sort}: ${orderLabel}`;
}

export function auctionWithinText(dayCount: number): string {
  return `Leilão em até ${countedText(dayCount, 'dia', 'dias')}`;
}

export function funnelSummaryText(lotCount: number, columnCount: number): string {
  return `${lotCountText(lotCount)} · ${countedText(columnCount, 'etapa', 'etapas')} · cada etapa mostra a sua regra de entrada`;
}

export function bidsSummaryText(bidCount: number, aboveCeilingCount: number): string {
  const records = countedText(bidCount, 'registro', 'registros');
  return `${records} · ${String(aboveCeilingCount)} acima do teto aprovado · o Knockdown nunca envia um lance`;
}

export function registeredText(date: string): string {
  return `Registrado em ${date}`;
}

export function lotCountText(count: number): string {
  return countedText(count, 'lote', 'lotes');
}

export function floorText(floorNumber: number): string {
  return floorNumber === 0 ? screenCopy.property.groundFloor : `${String(floorNumber)}º andar`;
}

export function momentText(dateText: string, time: string | null): string {
  return time == null ? dateText : `${dateText} às ${time}`;
}

export function dayCountText(dayCount: number): string {
  return nearDayTexts.get(dayCount) ?? `faltam ${countedText(dayCount, 'dia', 'dias')}`;
}
