import type { Task } from '#source/domain/tasks';
import { enumValue } from '#source/client/enums';
import { formatWholePercent } from '#source/client/format';
import { countedText } from '#source/client/texts/counted-text';
import { groupProblemLabel, taskLabel } from '#source/client/texts/group-labels';
import { checklistLabel, lotFieldLabel, professionLabel } from '#source/client/texts/lot-labels';
import { DEFAULT_AUCTIONEER_COMMISSION_IN_BASIS_POINTS } from '#source/contract/shared';
import {
  AfterAuctionStep,
  CHALLENGE_BUSINESS_DAY_COUNT,
  EVICTION_INJUNCTION_DAY_COUNT,
  LEASE_EXIT_DAY_COUNT,
  LEASE_NOTICE_DAY_COUNT,
  PAYMENT_HOUR_COUNT,
} from '#source/domain/after-auction';
import { ChecklistItem } from '#source/domain/diligence';
import { GroupProblem } from '#source/domain/group';
import { LotField } from '#source/domain/lot';
import { Profession } from '#source/domain/review';
import { TaskKind } from '#source/domain/tasks';

const afterAuctionStepTexts: Readonly<Record<AfterAuctionStep, string>> = {
  [AfterAuctionStep.END_LEASE]: `Para encerrar a locação, avise o inquilino em até ${countedText(LEASE_NOTICE_DAY_COUNT, 'dia', 'dias')} do registro. Ele tem ${countedText(LEASE_EXIT_DAY_COUNT, 'dia', 'dias')} para sair, e o aluguel continua até lá.`,
  [AfterAuctionStep.EVICT]: `No leilão judicial, peça a imissão na posse no mesmo processo. No extrajudicial, a ação de imissão na posse prevê liminar com ${countedText(EVICTION_INJUNCTION_DAY_COUNT, 'dia', 'dias')} para sair.`,
  [AfterAuctionStep.PAY_BID]: `Em geral em ${countedText(PAYMENT_HOUR_COUNT, 'hora', 'horas')}, pela guia do edital. Confira o valor e o favorecido antes de pagar.`,
  [AfterAuctionStep.PAY_COMMISSION]: `Em geral ${formatWholePercent(DEFAULT_AUCTIONEER_COMMISSION_IN_BASIS_POINTS)} do lance. Pague só na conta que o edital ou o site do leiloeiro indica.`,
  [AfterAuctionStep.PAY_TRANSFER_TAX]:
    'O cartório só registra com o ITBI pago. Em leilão a base costuma ser o valor da arrematação. Confirme com a prefeitura.',
  [AfterAuctionStep.REGISTER]: 'Leve o título e o ITBI pago ao cartório de registro de imóveis.',
  [AfterAuctionStep.REQUEST_TITLE]:
    'No leilão judicial, peça ao juiz a carta de arrematação e o mandado de imissão na posse. Nas outras vendas, assine a escritura ou o contrato.',
  [AfterAuctionStep.WAIT_CHALLENGE]: `No leilão judicial, o executado tem ${countedText(CHALLENGE_BUSINESS_DAY_COUNT, 'dia útil', 'dias úteis')} para alegar vício, como preço vil ou falta de intimação.`,
};

export function afterAuctionStepText(step: AfterAuctionStep): string {
  return afterAuctionStepTexts[step];
}

const taskReasonTexts: Readonly<Record<TaskKind, string>> = {
  [TaskKind.ADD_NOTICE_LINK]: 'O edital define as regras da venda.',
  [TaskKind.ADD_PROPERTY_RECORD_LINK]: 'A matrícula mostra o dono e os ônus.',
  [TaskKind.ADD_SOURCE_LINK]: 'Todo dado do lote precisa de uma fonte.',
  [TaskKind.CHECK_PROPERTY_TAX]: 'IPTU atrasado pode virar custo de quem compra.',
  [TaskKind.CHOOSE_PURCHASE_STRUCTURE]:
    'Uma compra em grupo precisa de uma estrutura aprovada por um advogado.',
  [TaskKind.FILL_COST_LINE]: 'Um custo sem valor deixa os resultados sem cálculo.',
  [TaskKind.FILL_MONTHS_TO_SALE]: 'Custos mensais precisam do tempo até a venda.',
  [TaskKind.FILL_SALE_PRICE]: 'Todo resultado parte do preço de venda.',
  [TaskKind.FIX_PURCHASE_GROUP]: 'Os papéis, as cotas ou os aportes do grupo não fecham.',
  [TaskKind.RECHECK_SALE_TERMS]:
    'O leilão é nesta semana, e as datas e os valores foram conferidos antes disso.',
  [TaskKind.RECORD_AUCTION_DATES]:
    'Sem a data de cada praça não dá para saber até quando dar o lance.',
  [TaskKind.REQUEST_REVIEW]: 'Um profissional precisa revisar as hipóteses da área dele.',
  [TaskKind.RESOLVE_CONCERN]: 'Um membro marcou este item da diligência com problema.',
  [TaskKind.RESOLVE_SOURCE_CONFLICT]:
    'A última lista discorda de um valor que um membro confirmou.',
};

export function taskReasonText(kind: TaskKind): string {
  return taskReasonTexts[kind];
}

const taskEvidenceTexts: Readonly<Record<TaskKind, string>> = {
  [TaskKind.ADD_NOTICE_LINK]: 'Um link para o edital deste lote.',
  [TaskKind.ADD_PROPERTY_RECORD_LINK]: 'Um link para uma cópia recente da matrícula.',
  [TaskKind.ADD_SOURCE_LINK]: 'O link da página do lote.',
  [TaskKind.CHECK_PROPERTY_TAX]:
    'A dívida de cada ano no portal da prefeitura, ou a resposta do checklist.',
  [TaskKind.CHOOSE_PURCHASE_STRUCTURE]: 'A estrutura que o grupo escolheu com o advogado.',
  [TaskKind.FILL_COST_LINE]: 'Um valor ou uma taxa, com a evidência.',
  [TaskKind.FILL_MONTHS_TO_SALE]: 'O número de meses até a venda.',
  [TaskKind.FILL_SALE_PRICE]: 'Um preço de venda com a evidência.',
  [TaskKind.FIX_PURCHASE_GROUP]:
    'Um titular do lance, um aporte máximo para cada membro e cotas que fecham.',
  [TaskKind.RECHECK_SALE_TERMS]:
    'Abra o edital e salve as condições de venda de novo, mesmo que nada tenha mudado.',
  [TaskKind.RECORD_AUCTION_DATES]:
    'As datas, os horários e os lances mínimos das praças, copiados do edital ou do site do leiloeiro.',
  [TaskKind.REQUEST_REVIEW]: 'Nome, número de registro, data e escopo do profissional.',
  [TaskKind.RESOLVE_CONCERN]: 'Uma observação e uma fonte que resolvam o problema.',
  [TaskKind.RESOLVE_SOURCE_CONFLICT]: 'Uma nova versão do valor, com a fonte.',
};

export function taskEvidenceText(kind: TaskKind): string {
  return taskEvidenceTexts[kind];
}

const subjectLabels: Readonly<Partial<Record<TaskKind, (subject: string) => string>>> = {
  [TaskKind.FIX_PURCHASE_GROUP]: (subject) =>
    memberLabel(Object.values(GroupProblem), subject, groupProblemLabel),
  [TaskKind.RECHECK_SALE_TERMS]: () => '',
  [TaskKind.RECORD_AUCTION_DATES]: () => '',
  [TaskKind.REQUEST_REVIEW]: (subject) =>
    memberLabel(Object.values(Profession), subject, professionLabel),
  [TaskKind.RESOLVE_CONCERN]: (subject) =>
    memberLabel(Object.values(ChecklistItem), subject, checklistLabel),
  [TaskKind.RESOLVE_SOURCE_CONFLICT]: (subject) =>
    memberLabel(Object.values(LotField), subject, lotFieldLabel),
};

export function taskText(task: Task): string {
  const labelOf = subjectLabels[task.kind];
  const subject = labelOf == null ? task.subject : labelOf(task.subject);
  return subject.length === 0 ? taskLabel(task.kind) : `${taskLabel(task.kind)}: ${subject}`;
}

function memberLabel<T extends string>(
  members: ReadonlyArray<T>,
  subject: string,
  labelOf: (member: T) => string,
): string {
  const member = enumValue(members, subject);
  return member == null ? subject : labelOf(member);
}
