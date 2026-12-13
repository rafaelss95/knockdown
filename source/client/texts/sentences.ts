import type { FunnelColumn } from '#source/domain/funnel';
import type { LotStatus } from '#source/domain/lot-status';
import type { CaseSettings } from '#source/domain/scenario-cases';
import type { Task } from '#source/domain/tasks';
import { copy } from '#source/client/copy';
import { enumValue } from '#source/client/enums';
import { formatWholePercent } from '#source/client/format';
import { countedText, countForm, groupedNumber } from '#source/client/texts/counted-text';
import {
  decisionSubjectLabel,
  funnelColumnLabel,
  groupProblemLabel,
  lotStatusLabel,
  taskLabel,
} from '#source/client/texts/group-labels';
import { checklistLabel, lotFieldLabel, professionLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { DEFAULT_AUCTIONEER_COMMISSION_IN_BASIS_POINTS } from '#source/contract/shared';
import {
  AfterAuctionStep,
  CHALLENGE_BUSINESS_DAY_COUNT,
  EVICTION_INJUNCTION_DAY_COUNT,
  LEASE_EXIT_DAY_COUNT,
  LEASE_NOTICE_DAY_COUNT,
  PAYMENT_HOUR_COUNT,
} from '#source/domain/after-auction';
import { DAILY_RUN_CLOCK_TIME } from '#source/domain/calendar';
import { LikelihoodReason } from '#source/domain/debt';
import { DecisionOutcome, DecisionSubject } from '#source/domain/decision';
import { ChecklistItem } from '#source/domain/diligence';
import { GroupProblem } from '#source/domain/group';
import { LotField, LotSource } from '#source/domain/lot';
import {
  LOW_PRICE_IN_BASIS_POINTS,
  RecordAlert,
  RecordFlag,
  RiskLevel,
} from '#source/domain/record-reading';
import { Profession } from '#source/domain/review';
import { AUCTION_WINDOW_DAY_COUNT } from '#source/domain/sale-terms';
import { TaskKind } from '#source/domain/tasks';

const CHOICE_SUMMARY_LENGTH = 26;
const BASIS_POINTS_PER_PERCENT = 100;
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

export function selectLotText(title: string): string {
  return `Selecionar ${title}`;
}

export function selectedLotsText(count: number): string {
  if (count === 0) {
    return 'Nenhum lote selecionado';
  }
  return countedText(count, 'lote selecionado', 'lotes selecionados');
}

export function clashingAuctionTitle(count: number): string {
  return count === 1 ? 'Outro leilão do mesmo horário' : 'Outros leilões do mesmo horário';
}

export function clashingAuctionText(count: number): string {
  const choice = count === 1 ? 'qual dos dois' : 'qual destes';
  return `O grupo não consegue acompanhar dois lances ao mesmo tempo. Escolha ${choice} o grupo quer:`;
}

export function inviteDescription(groupName: string): string {
  return `Envie um convite para participar do grupo ${groupName}. A pessoa só terá acesso depois de aceitar.`;
}

export function listDownloadPendingText(states: readonly string[]): string {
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

export function archivedDoneText(changedCount: number, keptCount = 0): string {
  return batchResultText(
    { changedCount, keptCount },
    {
      allKept: { many: 'lotes já estavam arquivados.', one: 'O lote já estava arquivado.' },
      changed: { many: 'arquivados', one: 'arquivado' },
      kept: { many: 'já estavam', one: 'já estava' },
    },
  );
}

export function restoredDoneText(changedCount: number, keptCount = 0): string {
  return batchResultText(
    { changedCount, keptCount },
    {
      allKept: { many: 'lotes já estavam ativos.', one: 'O lote já estava ativo.' },
      changed: { many: 'desarquivados', one: 'desarquivado' },
      kept: { many: 'já estavam ativos', one: 'já estava ativo' },
    },
  );
}

function batchResultText(counts: BatchCounts, words: BatchWords): string {
  const { changedCount, keptCount } = counts;
  if (changedCount === 0) {
    return keptCount === 1 ? words.allKept.one : `Os ${String(keptCount)} ${words.allKept.many}`;
  }
  if (keptCount === 0) {
    return `${countedText(changedCount, `lote ${words.changed.one}`, `lotes ${words.changed.many}`)}.`;
  }
  const changed = countedText(
    changedCount,
    `foi ${words.changed.one}`,
    `foram ${words.changed.many}`,
  );
  const kept =
    keptCount === 1
      ? `O outro ${words.kept.one}.`
      : `Os outros ${String(keptCount)} ${words.kept.many}.`;
  return `Dos ${String(changedCount + keptCount)} lotes, ${changed}. ${kept}`;
}

export function lotStatusesText(statuses: readonly LotStatus[]): string {
  return statuses.map((status: LotStatus) => lotStatusLabel(status).toLowerCase()).join(' e ');
}

export function notificationTitle(actorName: string | null, label: string): string {
  const subject = actorName ?? copy.app.productName;
  return `${subject} ${label.charAt(0).toLocaleLowerCase('pt-BR')}${label.slice(1)}`;
}

export function groupNamedText(name: string): string {
  return `Grupo ${name}`;
}

export function movedLotsText(column: FunnelColumn, changedCount: number, keptCount = 0): string {
  const label = funnelColumnLabel(column);
  return batchResultText(
    { changedCount, keptCount },
    {
      allKept: { many: `lotes já estavam em ${label}.`, one: `O lote já estava em ${label}.` },
      changed: { many: `movidos para ${label}`, one: `movido para ${label}` },
      kept: { many: 'já estavam lá', one: 'já estava lá' },
    },
  );
}

export function archivedLotText(date: string): string {
  return `Este lote está arquivado desde ${date}. Ele saiu da lista e do funil, mas nada foi apagado.`;
}

export function archivedLineText(date: string, name: string): string {
  return name.length === 0 ? `arquivado em ${date}` : `arquivado em ${date} por ${name}`;
}

export function editLotTitle(identifier: string): string {
  return `Editar lote ${identifier}`;
}

export function lastModifiedText(moment: string): string {
  return `Última modificação em ${moment}`;
}

export function groupSummaryText(memberCount: number, adminName: string): string {
  const members = memberCountText(memberCount);
  return adminName.length === 0 ? members : `${members} · admin: ${adminName}`;
}

export function joinedToastText(groupName: string): string {
  return `Você entrou no ${groupName}.`;
}

export function pendingInvitationsText(count: number): string {
  const invitations = countedText(count, 'convite pendente', 'convites pendentes');
  return `Você tem ${invitations}. Ao aceitar, terá acesso aos lotes e decisões do grupo.`;
}

export function receivedInvitationText(
  inviterName: string,
  memberCount: number,
  date: string,
): string {
  const partners = countedText(memberCount, 'sócio', 'sócios');
  return `Convite de ${inviterName} · ${partners} · enviado em ${date}`;
}

export function ceilingProposalText(amount: string): string {
  return `Teto de lance de ${amount}`;
}

export function approvedCeilingText(amount: string, date: string): string {
  return `Teto de ${amount} aprovado em ${date} · número congelado`;
}

export function ceilingVoteText(amount: string): string {
  return `Votar no teto de ${amount}`;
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

export function pendingInvitationsTitle(count: number): string {
  return `${screenCopy.invitation.pendingTitle} · ${String(count)}`;
}

export function invitationSentText(date: string): string {
  return `convite enviado em ${date} · ainda não aceitou`;
}

export function bouncedInvitationText(email: string): string {
  return `O e-mail para ${email} voltou. Confira o endereço ou convide de novo.`;
}

export function cancelInvitationText(email: string): string {
  return `Tem certeza que deseja cancelar o convite para ${email}? O convite deixa de valer, e você pode convidar de novo depois.`;
}

export function adminLinkText(adminNames: string): string {
  const who =
    adminNames.length === 0
      ? 'à pessoa marcada como Admin no grupo'
      : `a ${adminNames} ou à pessoa marcada como Admin no grupo`;
  return `Convidar, editar grupo, remover membros, mudar premissas e mudar regras de decisão são ações de admin. Seu acesso aqui é de sócio: peça ${who}.`;
}

export function removeMemberText(name: string): string {
  return `Tem certeza que deseja remover ${name} do grupo? A pessoa perde o acesso aos lotes e às decisões do grupo, e o que já registrou continua no histórico.`;
}

export function archiveTitle(count: number): string {
  return count === 1 ? 'Arquivar lote' : 'Arquivar lotes';
}

export function archiveText(count: number): string {
  const question =
    count === 1
      ? 'Tem certeza que deseja arquivar o lote?'
      : `Tem certeza que deseja arquivar os ${String(count)} lotes?`;
  return `${question} Os lotes arquivados saem da lista e voltam quando alguém os desarquiva.`;
}

export function moveLotsTitle(count: number): string {
  return count === 1 ? 'Mover lote' : 'Mover lotes';
}

export function destinationText(column: FunnelColumn, count: number): string {
  return `${count === 1 ? 'Vai' : 'Vão'} para ${funnelColumnLabel(column)}:`;
}

export function moreLotsText(count: number): string {
  return `e mais ${String(count)}`;
}

export function movedText(title: string, column: FunnelColumn): string {
  return `${title} foi para ${funnelColumnLabel(column)}.`;
}

export function blockingGroupsText(groupNames: readonly string[]): string {
  return `Você é o único admin de ${groupNames.join(', ')}, e o grupo precisa de pelo menos um admin. Torne outra pessoa admin em Membros e volte aqui.`;
}

export function deletedPersonText(displayName: string): string {
  return `${displayName} (excluído)`;
}

export function soloGroupsText(groupNames: readonly string[]): string {
  return `Também serão apagados os grupos em que só você está: ${groupNames.join(', ')}.`;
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

export function joinedGroupText(groupName: string): string {
  return `Você entrou no grupo ${groupName}`;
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

export function groupsSubtitleText(count: number): string {
  const groups = countedText(count, 'grupo', 'grupos');
  return `Você está em ${groups}. O grupo atual aparece marcado, e é nele que a triagem e os lotes mostram os números.`;
}

function memberCountText(count: number): string {
  return countedText(count, 'membro', 'membros');
}

export function groupTargetChipText(target: string): string {
  return `Alvo do grupo: ${target}`;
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
  forNames: readonly string[],
  againstNames: readonly string[],
  waitingNames: readonly string[],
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
    case DecisionSubject.TRIAGE:
      return `aprovado em ${date}`;
    case DecisionSubject.SET_CEILING:
      return `aprovado em ${date} · número congelado`;
  }
}

export function decisionOutcomeText(
  outcome: DecisionOutcome,
  subject: DecisionSubject,
  date: string,
  waitingNames: readonly string[],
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

export function memberTermsText(contribution: string, share: string): string {
  return `teto ${contribution} · cota ${share}`;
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

export function editMemberText(name: string): string {
  return `Alterar ${name}`;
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

export function choiceSummary(labels: readonly string[]): string {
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

export function scenarioCasesNote(settings: CaseSettings): string {
  return `Otimista: venda ${basisPointsText(settings.optimisticSaleRiseInBasisPoints)} maior e ${String(settings.optimisticFewerMonths)} meses a menos. Pessimista: venda ${basisPointsText(settings.pessimisticSaleDropInBasisPoints)} menor e ${String(settings.pessimisticExtraMonths)} meses a mais, como num atraso na desocupação. Um lote que vale a pena e perde dinheiro no pessimista vira risco a pesar.`;
}

export function pessimisticLossText(loss: string, settings: CaseSettings): string {
  return `Perde ${loss} no cenário pessimista (venda ${basisPointsText(settings.pessimisticSaleDropInBasisPoints)} menor e ${String(settings.pessimisticExtraMonths)} meses a mais).`;
}

function basisPointsText(basisPoints: number): string {
  return `${String(basisPoints / BASIS_POINTS_PER_PERCENT)}%`;
}

export function riskLevelReason(level: RiskLevel): string {
  switch (level) {
    case RiskLevel.HIGH:
      return 'Há um alerta que pode anular a compra ou tirar a posse; só siga com o advogado.';
    case RiskLevel.LOW:
      return 'Nada do que foi registrado pede cuidado especial; confira os originais antes do lance.';
    case RiskLevel.MEDIUM:
      return 'Há pontos de atenção que mudam custo ou prazo; confira cada alerta antes do lance.';
  }
}

export function likelihoodReasonText(reason: LikelihoodReason): string {
  switch (reason) {
    case LikelihoodReason.FOLLOWS_PROPERTY:
      return 'a dívida acompanha o imóvel, e o credor pode cobrar do novo dono se o antigo não pagar';
    case LikelihoodReason.NOTICE_NAMES_BUYER:
      return 'o edital põe a dívida no comprador';
    case LikelihoodReason.PAID_FROM_PRICE:
      return 'a dívida sai do valor do lance';
    case LikelihoodReason.SELLER_PAYS:
      return 'o edital põe a dívida no vendedor';
    case LikelihoodReason.TAX_IN_PRICE:
      return 'no leilão judicial o IPTU anterior sai do valor do lance (art. 130 do CTN)';
    case LikelihoodReason.TRANSFER_NEEDS_IT:
      return 'o cartório pode exigir o laudêmio quitado para registrar';
  }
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
  return `Mediana por m² vezes a área do lote, menos ${basisPointsText(discountInBasisPoints)} de negociação sobre o preço pedido.`;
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

export function bedroomCountText(count: number): string {
  return countedText(count, 'quarto', 'quartos');
}

export function bathroomCountText(count: number): string {
  return countedText(count, 'banheiro', 'banheiros');
}

export function parkingCountText(count: number): string {
  return countedText(count, 'vaga', 'vagas');
}

export function floorWithElevatorText(floorNumber: number, hasElevator: boolean | null): string {
  const floor = floorText(floorNumber);
  if (hasElevator == null) {
    return floor;
  }
  return hasElevator ? `${floor} · com elevador` : `${floor} · sem elevador`;
}

export function countAtLeastText(count: number): string {
  return `${String(count)} ou mais`;
}

export function floorText(floorNumber: number): string {
  return floorNumber === 0 ? screenCopy.property.groundFloor : `${String(floorNumber)}º andar`;
}

export function recordAlertText(alert: RecordAlert): string {
  switch (alert) {
    case RecordAlert.ADVERSE_POSSESSION:
      return 'Usucapião na matrícula: o curso desaconselha participar.';
    case RecordAlert.ATTACHMENTS:
      return 'Penhoras na matrícula: monte a ordem de pagamento (trabalhista, tributos, garantia real e as demais por data). A baixa vem depois da arrematação.';
    case RecordAlert.BARE_OWNERSHIP:
      return 'Nua-propriedade: sem uso nem aluguel enquanto durar o usufruto, que pode ser vitalício.';
    case RecordAlert.CREDITORS_RANKING:
      return 'O edital não diz quem paga a dívida que o lance não cobrir: monte o concurso de credores.';
    case RecordAlert.DATES_UNNOTIFIED:
      return 'O devedor não foi avisado das datas do leilão (art. 27, § 2º-A, da Lei 9.514). Se isso anula o leilão é tema para o advogado.';
    case RecordAlert.DEBTOR_NOTICES_UNKNOWN:
      return 'Leilão extrajudicial: confira se a intimação para purgar a mora foi registrada e se o devedor foi avisado das datas do leilão.';
    case RecordAlert.DEBTOR_UNNOTIFIED:
      return 'O devedor não foi intimado para purgar a mora: a falta dessa intimação pode anular a consolidação e o leilão (art. 26 e art. 30 da Lei 9.514).';
    case RecordAlert.FOREIRO:
      return 'Imóvel foreiro: a transferência paga laudêmio e o imóvel paga foro todo ano. Confira os valores com a SPU ou com o senhorio antes do lance.';
    case RecordAlert.FIDUCIARY_LIEN:
      return 'Alienação fiduciária: no leilão judicial vai só o direito do devedor, e o saldo pode ficar com você.';
    case RecordAlert.IDEAL_FRACTION:
      return 'Parte ideal: você vira dono junto com outras pessoas e não decide sozinho sobre o imóvel.';
    case RecordAlert.INALIENABILITY:
      return 'Inalienabilidade: não impede o leilão, e o juiz a cancela depois da arrematação.';
    case RecordAlert.LEASE:
      return 'Locação na matrícula: um contrato com vigência e averbado pode valer contra você.';
    case RecordAlert.LOW_PRICE:
      return `Lance abaixo de ${formatWholePercent(LOW_PRICE_IN_BASIS_POINTS)} da avaliação: risco de preço vil no leilão judicial. Na Justiça do Trabalho a regra pode ser outra.`;
    case RecordAlert.MORTGAGE_UNNOTIFIED:
      return 'Hipoteca sem a intimação do credor confirmada: não a trate como cancelada sem ler o processo com advogado.';
    case RecordAlert.OTHER_DEBTS_TO_BUYER:
      return 'Outros débitos ficam com o arrematante: o condomínio pode passar a você.';
    case RecordAlert.PAID_FROM_PRICE:
      return 'IPTU e condomínio saem do lance e a diferença é sua: some as dívidas e compare com o lance.';
    case RecordAlert.RIGHTS:
      return 'Leilão de direitos: o saldo do contrato pode ficar com você, e ITBI e registro podem sair em dobro.';
    case RecordAlert.SEPARATE_PARKING:
      return 'Vaga com matrícula própria: confira se a vaga vai junto no leilão.';
    case RecordAlert.SETTLEMENT_IN_KIND:
      return 'Dação em pagamento: o dono atual recebeu o imóvel por uma dívida. Confira as dívidas dele.';
    case RecordAlert.STALE_APPRAISAL:
      return 'Laudo com mais de um ano: atualize a avaliação pelo índice do tribunal antes de calcular o lance.';
    case RecordAlert.UNAVAILABILITY:
      return 'Indisponibilidade: não impede o leilão. Peça o cancelamento em cada processo depois da arrematação.';
    case RecordAlert.USUFRUCT:
      return 'Usufruto: quem tem o direito precisa ser intimado da data do leilão.';
  }
}

export function recordFlagPatterns(): readonly RecordFlagPattern[] {
  return [
    { flag: RecordFlag.MORTGAGE, pattern: /\bhipoteca/u },
    { flag: RecordFlag.FIDUCIARY_LIEN, pattern: /alienacao fiduciaria/u },
    { flag: RecordFlag.UNAVAILABILITY, pattern: /\bindisponibilidade/u },
    { flag: RecordFlag.INALIENABILITY, pattern: /\binalienabilidade/u },
    { flag: RecordFlag.USUFRUCT, pattern: /\busufruto/u },
    { flag: RecordFlag.ADVERSE_POSSESSION, pattern: /\busucapiao/u },
    { flag: RecordFlag.SETTLEMENT_IN_KIND, pattern: /dacao em pagamento/u },
    { flag: RecordFlag.LEASE, pattern: /\blocacao\b/u },
    {
      flag: RecordFlag.FOREIRO,
      pattern: /\bforeir|\baforamento|\benfiteuse|terreno de marinha|\blaudemio/u,
    },
  ];
}

export function attachmentPatterns(): AttachmentPatterns {
  return {
    canceled: /cancelamento d[ae] penhora|penhora[^.]{0,60}cancelad/gu,
    mentioned: /\bpenhora\b/gu,
  };
}

export function afterAuctionStepText(step: AfterAuctionStep): string {
  switch (step) {
    case AfterAuctionStep.END_LEASE:
      return `Para encerrar a locação, avise o inquilino em até ${countedText(LEASE_NOTICE_DAY_COUNT, 'dia', 'dias')} do registro. Ele tem ${countedText(LEASE_EXIT_DAY_COUNT, 'dia', 'dias')} para sair, e o aluguel continua até lá.`;
    case AfterAuctionStep.EVICT:
      return `No leilão judicial, peça a imissão na posse no mesmo processo. No extrajudicial, a ação de imissão na posse prevê liminar com ${countedText(EVICTION_INJUNCTION_DAY_COUNT, 'dia', 'dias')} para sair.`;
    case AfterAuctionStep.PAY_BID:
      return `Em geral em ${countedText(PAYMENT_HOUR_COUNT, 'hora', 'horas')}, pela guia do edital. Confira o valor e o favorecido antes de pagar.`;
    case AfterAuctionStep.PAY_COMMISSION:
      return `Em geral ${formatWholePercent(DEFAULT_AUCTIONEER_COMMISSION_IN_BASIS_POINTS)} do lance. Pague só na conta que o edital ou o site do leiloeiro indica.`;
    case AfterAuctionStep.PAY_TRANSFER_TAX:
      return 'O cartório só registra com o ITBI pago. Em leilão a base costuma ser o valor da arrematação. Confirme com a prefeitura.';
    case AfterAuctionStep.REGISTER:
      return 'Leve o título e o ITBI pago ao cartório de registro de imóveis.';
    case AfterAuctionStep.REQUEST_TITLE:
      return 'No leilão judicial, peça ao juiz a carta de arrematação e o mandado de imissão na posse. Nas outras vendas, assine a escritura ou o contrato.';
    case AfterAuctionStep.WAIT_CHALLENGE:
      return `No leilão judicial, o executado tem ${countedText(CHALLENGE_BUSINESS_DAY_COUNT, 'dia útil', 'dias úteis')} para alegar vício, como preço vil ou falta de intimação.`;
  }
}

export function momentText(dateText: string, time: string | null): string {
  return time == null ? dateText : `${dateText} às ${time}`;
}

export function dayCountText(dayCount: number): string {
  if (dayCount === 0) {
    return 'hoje';
  }
  if (dayCount === 1) {
    return 'amanhã';
  }
  return `faltam ${String(dayCount)} dias`;
}

export function taskReasonText(kind: TaskKind): string {
  switch (kind) {
    case TaskKind.ADD_NOTICE_LINK:
      return 'O edital define as regras da venda.';
    case TaskKind.ADD_PROPERTY_RECORD_LINK:
      return 'A matrícula mostra o dono e os ônus.';
    case TaskKind.ADD_SOURCE_LINK:
      return 'Todo dado do lote precisa de uma fonte.';
    case TaskKind.CHECK_PROPERTY_TAX:
      return 'IPTU atrasado pode virar custo de quem compra.';
    case TaskKind.CHOOSE_PURCHASE_STRUCTURE:
      return 'Uma compra em grupo precisa de uma estrutura aprovada por um advogado.';
    case TaskKind.FILL_COST_LINE:
      return 'Um custo sem valor deixa os resultados sem cálculo.';
    case TaskKind.FILL_MONTHS_TO_SALE:
      return 'Custos mensais precisam do tempo até a venda.';
    case TaskKind.FILL_SALE_PRICE:
      return 'Todo resultado parte do preço de venda.';
    case TaskKind.FIX_PURCHASE_GROUP:
      return 'Os papéis, as cotas ou os aportes do grupo não fecham.';
    case TaskKind.RECHECK_SALE_TERMS:
      return 'O leilão é nesta semana, e as datas e os valores foram conferidos antes disso.';
    case TaskKind.RECORD_AUCTION_DATES:
      return 'Sem a data de cada praça não dá para saber até quando dar o lance.';
    case TaskKind.REQUEST_REVIEW:
      return 'Um profissional precisa revisar as hipóteses da área dele.';
    case TaskKind.RESOLVE_CONCERN:
      return 'Um membro marcou este item da diligência com problema.';
    case TaskKind.RESOLVE_SOURCE_CONFLICT:
      return 'A última lista discorda de um valor que um membro confirmou.';
  }
}

export function taskEvidenceText(kind: TaskKind): string {
  switch (kind) {
    case TaskKind.ADD_NOTICE_LINK:
      return 'Um link para o edital deste lote.';
    case TaskKind.ADD_PROPERTY_RECORD_LINK:
      return 'Um link para uma cópia recente da matrícula.';
    case TaskKind.ADD_SOURCE_LINK:
      return 'O link da página do lote.';
    case TaskKind.CHECK_PROPERTY_TAX:
      return 'A dívida de cada ano no portal da prefeitura, ou a resposta do checklist.';
    case TaskKind.CHOOSE_PURCHASE_STRUCTURE:
      return 'A estrutura que o grupo escolheu com o advogado.';
    case TaskKind.FILL_COST_LINE:
      return 'Um valor ou uma taxa, com a evidência.';
    case TaskKind.FILL_MONTHS_TO_SALE:
      return 'O número de meses até a venda.';
    case TaskKind.FILL_SALE_PRICE:
      return 'Um preço de venda com a evidência.';
    case TaskKind.FIX_PURCHASE_GROUP:
      return 'Um titular do lance, um aporte máximo para cada membro e cotas que fecham.';
    case TaskKind.RECHECK_SALE_TERMS:
      return 'Abra o edital e salve as condições de venda de novo, mesmo que nada tenha mudado.';
    case TaskKind.RECORD_AUCTION_DATES:
      return 'As datas, os horários e os lances mínimos das praças, copiados do edital ou do site do leiloeiro.';
    case TaskKind.REQUEST_REVIEW:
      return 'Nome, número de registro, data e escopo do profissional.';
    case TaskKind.RESOLVE_CONCERN:
      return 'Uma observação e uma fonte que resolvam o problema.';
    case TaskKind.RESOLVE_SOURCE_CONFLICT:
      return 'Uma nova versão do valor, com a fonte.';
  }
}

export function taskText(task: Task): string {
  const subject = taskSubjectLabel(task);
  return subject.length === 0 ? taskLabel(task.kind) : `${taskLabel(task.kind)}: ${subject}`;
}

function taskSubjectLabel(task: Task): string {
  switch (task.kind) {
    case TaskKind.ADD_NOTICE_LINK:
    case TaskKind.ADD_PROPERTY_RECORD_LINK:
    case TaskKind.ADD_SOURCE_LINK:
    case TaskKind.CHECK_PROPERTY_TAX:
    case TaskKind.CHOOSE_PURCHASE_STRUCTURE:
    case TaskKind.FILL_COST_LINE:
    case TaskKind.FILL_MONTHS_TO_SALE:
    case TaskKind.FILL_SALE_PRICE:
      return task.subject;
    case TaskKind.FIX_PURCHASE_GROUP: {
      const problem = enumValue(Object.values(GroupProblem), task.subject);
      return problem == null ? task.subject : groupProblemLabel(problem);
    }
    case TaskKind.RECHECK_SALE_TERMS:
    case TaskKind.RECORD_AUCTION_DATES:
      return '';
    case TaskKind.REQUEST_REVIEW: {
      const profession = enumValue(Object.values(Profession), task.subject);
      return profession == null ? task.subject : professionLabel(profession);
    }
    case TaskKind.RESOLVE_CONCERN: {
      const item = enumValue(Object.values(ChecklistItem), task.subject);
      return item == null ? task.subject : checklistLabel(item);
    }
    case TaskKind.RESOLVE_SOURCE_CONFLICT: {
      const field = enumValue(Object.values(LotField), task.subject);
      return field == null ? task.subject : lotFieldLabel(field);
    }
  }
}

export type AttachmentPatterns = { canceled: RegExp; mentioned: RegExp };

type BatchCounts = { changedCount: number; keptCount: number };

type BatchWords = { allKept: CountedWords; changed: CountedWords; kept: CountedWords };

type CountedWords = { many: string; one: string };

export type RecordFlagPattern = { flag: RecordFlag; pattern: RegExp };
