import { formatPercent } from '#source/client/format';
import { countedText } from '#source/client/texts/counted-text';
import { RowProblem } from '#source/contract/list-import';
import { LotOrder } from '#source/contract/list-query';
import { ActivityKind, DealChange, SettingsPart } from '#source/contract/shared';
import { BidProgressStatus, PaymentMethod } from '#source/domain/bid';
import { DecisionOutcome, DecisionRule, DecisionSubject } from '#source/domain/decision';
import { TextKind, textLimits } from '#source/domain/field-limits';
import { FunnelColumn, MoveReason } from '#source/domain/funnel';
import {
  BindingLimit,
  GroupProblem,
  MemberRole,
  MINIMUM_MEMBER_COUNT,
  PurchaseStructure,
  ShareMode,
} from '#source/domain/group';
import { LotSource } from '#source/domain/lot';
import { LotStatus } from '#source/domain/lot-status';
import { WHOLE_IN_BASIS_POINTS } from '#source/domain/money';
import { TaskEffect, TaskKind } from '#source/domain/tasks';
import { Verdict } from '#source/domain/verdict';

const activityLabels: Readonly<Record<ActivityKind, string>> = {
  [ActivityKind.BID_EDITED]: 'Alterou um lance',
  [ActivityKind.BID_RECORDED]: 'Registrou um lance',
  [ActivityKind.BID_UNDONE]: 'Desfez um lance',
  [ActivityKind.CARD_MOVED]: 'Moveu um card',
  [ActivityKind.CHECKLIST_ANSWERED]: 'Respondeu um item do checklist',
  [ActivityKind.COMPARABLE_ADDED]: 'Registrou um anúncio comparável',
  [ActivityKind.COMPARABLE_REMOVED]: 'Removeu um anúncio comparável',
  [ActivityKind.COST_LINE_REMOVED]: 'Removeu uma linha de custo',
  [ActivityKind.COST_LINE_SAVED]: 'Salvou uma linha de custo',
  [ActivityKind.DAILY_RUN]: 'Conferiu todos os cards',
  [ActivityKind.DEAL_CHANGED]: 'Alterou o negócio',
  [ActivityKind.DEBT_RECORDED]: 'Registrou uma dívida',
  [ActivityKind.DEBT_REMOVED]: 'Removeu uma dívida',
  [ActivityKind.DOCUMENTS_CHANGED]: 'Alterou os documentos de um lote',
  [ActivityKind.LIST_CHECKED]: 'Testou o download automático da lista da CAIXA',
  [ActivityKind.LIST_IMPORTED]: 'Importou uma lista',
  [ActivityKind.LOT_ARCHIVED]: 'Arquivou um lote',
  [ActivityKind.LOT_CHANGED]: 'Registrou uma mudança num lote',
  [ActivityKind.LOT_CREATED]: 'Adicionou um lote',
  [ActivityKind.LOT_RESTORED]: 'Desarquivou um lote',
  [ActivityKind.RECORD_READ]: 'Registrou a leitura da matrícula e do edital',
  [ActivityKind.REVIEW_RECORDED]: 'Registrou uma revisão profissional',
  [ActivityKind.SALE_TERMS_CHANGED]: 'Alterou as condições de venda de um lote',
  [ActivityKind.SALE_TERMS_CHECKED]: 'Conferiu de novo as condições de venda',
  [ActivityKind.SCENARIO_CHANGED]: 'Alterou o cenário',
  [ActivityKind.SETTINGS_CHANGED]: 'Alterou as configurações do grupo',
  [ActivityKind.VOTE_CAST]: 'Registrou um voto',
};

export function activityLabel(kind: ActivityKind): string {
  return activityLabels[kind];
}

const bidProgressStatusLabels: Readonly<Record<BidProgressStatus, string>> = {
  [BidProgressStatus.LOST]: 'Perdido',
  [BidProgressStatus.OUTBID]: 'Superado',
  [BidProgressStatus.PLACED]: 'Feito',
  [BidProgressStatus.PLANNED]: 'Planejado',
  [BidProgressStatus.WITHDRAWN]: 'Retirado',
  [BidProgressStatus.WON]: 'Arrematado',
};

export function bidProgressStatusLabel(progressStatus: BidProgressStatus): string {
  return bidProgressStatusLabels[progressStatus];
}

const bindingLabels: Readonly<Record<BindingLimit, string>> = {
  [BindingLimit.BOTH]: 'O retorno e o bolso limitam juntos',
  [BindingLimit.POCKET]: 'O bolso limita',
  [BindingLimit.RETURN]: 'O retorno limita',
};

export function bindingLabel(limit: BindingLimit): string {
  return bindingLabels[limit];
}

const funnelColumnLabels: Readonly<Record<FunnelColumn, string>> = {
  [FunnelColumn.BID_PLACED]: 'Lance feito',
  [FunnelColumn.DILIGENCE]: 'Diligência',
  [FunnelColumn.DISCARDED]: 'Descartado',
  [FunnelColumn.DISCOVERED]: 'Descoberto',
  [FunnelColumn.IN_ANALYSIS]: 'Em análise',
  [FunnelColumn.READY_TO_BID]: 'Pronto para lance',
  [FunnelColumn.WON]: 'Arrematado',
};

export function funnelColumnLabel(column: FunnelColumn): string {
  return funnelColumnLabels[column];
}

const funnelRuleLabels: Readonly<Record<FunnelColumn, string>> = {
  [FunnelColumn.BID_PLACED]: 'Um lance foi registrado como feito',
  [FunnelColumn.DILIGENCE]: 'Os links do edital e da matrícula estão registrados',
  [FunnelColumn.DISCARDED]: 'A triagem rejeitou, ou um membro descartou com um motivo',
  [FunnelColumn.DISCOVERED]: 'Importado ou digitado, e dentro da busca salva',
  [FunnelColumn.IN_ANALYSIS]: 'Passou na triagem',
  [FunnelColumn.READY_TO_BID]:
    'Sem pendência crítica, com teto, e o lance aprovado pela regra de decisão do grupo',
  [FunnelColumn.WON]: 'Um lance foi registrado como arrematado',
};

export function funnelRuleLabel(column: FunnelColumn): string {
  return funnelRuleLabels[column];
}

const dealChangeLabels: Readonly<Record<DealChange, string>> = {
  [DealChange.JOINED]: 'Entrou no negócio',
  [DealChange.LEFT]: 'Saiu do negócio',
  [DealChange.MEMBER_UPDATED]: 'Alterou um membro',
  [DealChange.SHARE_MODE]: 'Alterou a divisão das cotas',
  [DealChange.TERMS]: 'Alterou a estrutura da compra ou a regra de saída',
};

export function dealChangeLabel(change: DealChange): string {
  return dealChangeLabels[change];
}

const decisionRuleLabels: Readonly<Record<DecisionRule, string>> = {
  [DecisionRule.EVERYONE]: 'Todos',
  [DecisionRule.MAJORITY_OF_PEOPLE]: 'Maioria das pessoas',
  [DecisionRule.MAJORITY_OF_SHARES]: 'Maioria das cotas',
};

export function decisionRuleLabel(rule: DecisionRule): string {
  return decisionRuleLabels[rule];
}

const decisionSubjectLabels: Readonly<Record<DecisionSubject, string>> = {
  [DecisionSubject.ACCEPT_OFFER]: 'Aceitar uma proposta de compra',
  [DecisionSubject.ENTER_AUCTION]: 'Dar lance neste leilão',
  [DecisionSubject.RENOVATION_OVER_BUDGET]: 'Gastar acima do orçamento da reforma',
  [DecisionSubject.SET_CEILING]: 'Definir o teto',
  [DecisionSubject.TRIAGE]: 'Triagem',
};

export function decisionSubjectLabel(subject: DecisionSubject): string {
  return decisionSubjectLabels[subject];
}

const groupProblemLabels: Readonly<Record<GroupProblem, string>> = {
  [GroupProblem.BIDDER_COUNT]: 'Escolha exatamente um titular do lance',
  [GroupProblem.MEMBER_COUNT]: `Um negócio precisa de pelo menos ${countedText(MINIMUM_MEMBER_COUNT, 'membro', 'membros')}`,
  [GroupProblem.MISSING_CONTRIBUTION]: 'Todo membro precisa de um aporte máximo',
  [GroupProblem.TYPED_SHARES_TOTAL]: `As cotas digitadas precisam somar ${formatPercent(WHOLE_IN_BASIS_POINTS)}`,
};

export function groupProblemLabel(problem: GroupProblem): string {
  return groupProblemLabels[problem];
}

const moveReasonLabels: Readonly<Record<MoveReason, string>> = {
  [MoveReason.BID_PLACED]: 'Um lance foi feito',
  [MoveReason.BID_WON]: 'O lance venceu',
  [MoveReason.DOCUMENTS_RECORDED]: 'Os documentos foram registrados',
  [MoveReason.READY_FOR_BID]: 'Pronto para o lance',
  [MoveReason.TRIAGE_APPROVED]: 'Triagem aprovada',
  [MoveReason.TRIAGE_REJECTED]: 'Triagem rejeitada',
  [MoveReason.UNDONE]: 'Um membro desfez o movimento automático',
  [MoveReason.VERDICT_LOSS]: 'Pelas premissas do grupo, dá prejuízo já no lance mínimo',
  [MoveReason.VERDICT_RECOVERED]: 'O veredito mudou e o lote deixou de dar prejuízo',
  [MoveReason.VERDICT_WORTHWHILE]: 'Pelas premissas do grupo, vale a pena',
};

export function moveReasonLabel(reason: MoveReason): string {
  return moveReasonLabels[reason];
}

export function moveCardLabel(title: string): string {
  return `Mover ${title}`;
}

const lotStatusLabels: Readonly<Record<LotStatus, string>> = {
  [LotStatus.ACTIVE]: 'Ativos',
  [LotStatus.ARCHIVED]: 'Arquivados',
};

export function lotStatusLabel(status: LotStatus): string {
  return lotStatusLabels[status];
}

export function lotActionsLabel(title: string): string {
  return `Ações de ${title}`;
}

const outcomeLabels: Readonly<Record<DecisionOutcome, string>> = {
  [DecisionOutcome.APPROVED]: 'Aprovada',
  [DecisionOutcome.OPEN]: 'Em aberto',
  [DecisionOutcome.REJECTED]: 'Rejeitada',
};

export function outcomeLabel(outcome: DecisionOutcome): string {
  return outcomeLabels[outcome];
}

const paymentMethodLabels: Readonly<Record<PaymentMethod, string>> = {
  [PaymentMethod.CASH]: 'À vista',
  [PaymentMethod.FINANCING]: 'Financiamento',
  [PaymentMethod.INSTALLMENTS]: 'Parcelado',
};

export function paymentMethodLabel(method: PaymentMethod): string {
  return paymentMethodLabels[method];
}

const purchaseStructureLabels: Readonly<Record<PurchaseStructure, string>> = {
  [PurchaseStructure.ALL_ON_RECORD]: 'Todos os membros na matrícula',
  [PurchaseStructure.COMPANY]: 'Uma empresa dos membros',
  [PurchaseStructure.HOLDER_WITH_CONTRACT]: 'Um titular com contrato entre os membros',
};

export function purchaseStructureLabel(structure: PurchaseStructure): string {
  return purchaseStructureLabels[structure];
}

const roleLabels: Readonly<Record<MemberRole, string>> = {
  [MemberRole.BIDDER]: 'Titular do lance',
  [MemberRole.MEMBER]: 'Membro',
};

export function roleLabel(role: MemberRole): string {
  return roleLabels[role];
}

export function onboardingStepLabel(stepNumber: number, stepCount: number, topic: string): string {
  return `Passo ${String(stepNumber)} de ${String(stepCount)} · ${topic}`;
}

const rowProblemLabels: Readonly<Record<RowProblem, string>> = {
  [RowProblem.INVALID_STATE]: `O estado não tem ${countedText(textLimits[TextKind.STATE].maximumLength, 'letra', 'letras')}`,
  [RowProblem.MISSING_IDENTIFIER]: 'Falta o número do imóvel',
};

export function rowProblemLabel(problem: RowProblem): string {
  return rowProblemLabels[problem];
}

const settingsPartLabels: Readonly<Record<SettingsPart, string>> = {
  [SettingsPart.ACCOUNT_DELETION]: 'Excluiu a conta e saiu do grupo',
  [SettingsPart.ASSUMPTIONS]: 'Alterou as premissas do grupo',
  [SettingsPart.INVITATION]: 'Convidou uma pessoa',
  [SettingsPart.MEMBER]: 'Adicionou um membro',
  [SettingsPart.NAME]: 'Renomeou o grupo',
  [SettingsPart.REMOVAL]: 'Removeu um membro',
  [SettingsPart.ROLE]: 'Mudou o papel de um membro',
  [SettingsPart.RULE]: 'Alterou uma regra de decisão',
  [SettingsPart.SEARCH]: 'Alterou a busca salva',
};

export function settingsPartLabel(part: SettingsPart): string {
  return settingsPartLabels[part];
}

const shareModeLabels: Readonly<Record<ShareMode, string>> = {
  [ShareMode.EQUAL]: 'Cotas iguais',
  [ShareMode.PROPORTIONAL]: 'Proporcional ao aporte máximo',
  [ShareMode.TYPED]: 'Percentuais digitados',
};

export function shareModeLabel(mode: ShareMode): string {
  return shareModeLabels[mode];
}

const lotOrderLabels: Readonly<Record<LotOrder, string>> = {
  [LotOrder.AUCTION]: 'leilão mais próximo',
  [LotOrder.DISCOUNT]: 'maior desconto',
  [LotOrder.NEWEST]: 'mais recentes',
  [LotOrder.PRICE]: 'menor preço',
  [LotOrder.RETURN]: 'maior retorno',
  [LotOrder.VERDICT]: 'veredito e praça',
};

export function lotOrderLabel(order: LotOrder): string {
  return lotOrderLabels[order];
}

const lotSourceLabels: Readonly<Record<LotSource, string>> = {
  [LotSource.CAIXA]: 'CAIXA',
  [LotSource.MANUAL]: 'Lote incluído à mão',
};

export function lotSourceLabel(source: LotSource): string {
  return lotSourceLabels[source];
}

export function stageLabel(stageNumber: number): string {
  return `${String(stageNumber)}ª praça`;
}

const taskLabels: Readonly<Record<TaskKind, string>> = {
  [TaskKind.ADD_NOTICE_LINK]: 'Adicionar o edital',
  [TaskKind.ADD_PROPERTY_RECORD_LINK]: 'Adicionar a matrícula',
  [TaskKind.ADD_SOURCE_LINK]: 'Adicionar o link da fonte deste lote',
  [TaskKind.CHECK_PROPERTY_TAX]: 'Conferir a dívida de IPTU',
  [TaskKind.CHOOSE_PURCHASE_STRUCTURE]: 'Escolher a estrutura da compra com o advogado',
  [TaskKind.FILL_COST_LINE]: 'Preencher a linha de custo',
  [TaskKind.FILL_MONTHS_TO_SALE]: 'Preencher os meses até a venda',
  [TaskKind.FILL_SALE_PRICE]: 'Preencher o preço de venda',
  [TaskKind.FIX_PURCHASE_GROUP]: 'Acertar o grupo de compra',
  [TaskKind.RECHECK_SALE_TERMS]: 'Conferir de novo as condições de venda',
  [TaskKind.RECORD_AUCTION_DATES]: 'Registrar as datas do leilão',
  [TaskKind.REQUEST_REVIEW]: 'Pedir uma revisão profissional',
  [TaskKind.RESOLVE_CONCERN]: 'Resolver o problema',
  [TaskKind.RESOLVE_SOURCE_CONFLICT]: 'Decidir o valor que a última lista contradiz',
};

export function taskLabel(kind: TaskKind): string {
  return taskLabels[kind];
}

const taskEffectLabels: Readonly<Record<TaskEffect, string>> = {
  [TaskEffect.BID_CEILING]: 'o teto de lance',
  [TaskEffect.EVIDENCE]: 'a evidência do lote',
  [TaskEffect.GROUP_SHARES]: 'as cotas do grupo',
  [TaskEffect.PROFIT]: 'o lucro',
  [TaskEffect.READY_TO_BID]: 'a ida para Pronto para lance',
};

export function taskEffectLabel(effect: TaskEffect): string {
  return taskEffectLabels[effect];
}

const verdictLabels: Readonly<Record<Verdict, string>> = {
  [Verdict.AT_RISK]: 'Risco a pesar',
  [Verdict.BELOW_TARGET]: 'Abaixo do alvo',
  [Verdict.INCOMPLETE]: 'Faltam dados',
  [Verdict.LOSS]: 'Prejuízo',
  [Verdict.WORTHWHILE]: 'Vale a pena',
};

export function verdictLabel(verdict: Verdict): string {
  return verdictLabels[verdict];
}
