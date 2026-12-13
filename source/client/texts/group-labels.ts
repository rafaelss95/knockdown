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

export function activityLabel(kind: ActivityKind): string {
  switch (kind) {
    case ActivityKind.BID_EDITED:
      return 'Alterou um lance';
    case ActivityKind.BID_RECORDED:
      return 'Registrou um lance';
    case ActivityKind.BID_UNDONE:
      return 'Desfez um lance';
    case ActivityKind.CARD_MOVED:
      return 'Moveu um card';
    case ActivityKind.CHECKLIST_ANSWERED:
      return 'Respondeu um item do checklist';
    case ActivityKind.COMPARABLE_ADDED:
      return 'Registrou um anúncio comparável';
    case ActivityKind.COMPARABLE_REMOVED:
      return 'Removeu um anúncio comparável';
    case ActivityKind.COST_LINE_REMOVED:
      return 'Removeu uma linha de custo';
    case ActivityKind.COST_LINE_SAVED:
      return 'Salvou uma linha de custo';
    case ActivityKind.DAILY_RUN:
      return 'Conferiu todos os cards';
    case ActivityKind.DEAL_CHANGED:
      return 'Alterou o negócio';
    case ActivityKind.DEBT_RECORDED:
      return 'Registrou uma dívida';
    case ActivityKind.DEBT_REMOVED:
      return 'Removeu uma dívida';
    case ActivityKind.DOCUMENTS_CHANGED:
      return 'Alterou os documentos de um lote';
    case ActivityKind.LIST_CHECKED:
      return 'Testou o download automático da lista da CAIXA';
    case ActivityKind.LIST_IMPORTED:
      return 'Importou uma lista';
    case ActivityKind.LOT_ARCHIVED:
      return 'Arquivou um lote';
    case ActivityKind.LOT_CHANGED:
      return 'Registrou uma mudança num lote';
    case ActivityKind.LOT_CREATED:
      return 'Adicionou um lote';
    case ActivityKind.LOT_RESTORED:
      return 'Desarquivou um lote';
    case ActivityKind.RECORD_READ:
      return 'Registrou a leitura da matrícula e do edital';
    case ActivityKind.REVIEW_RECORDED:
      return 'Registrou uma revisão profissional';
    case ActivityKind.SALE_TERMS_CHANGED:
      return 'Alterou as condições de venda de um lote';
    case ActivityKind.SALE_TERMS_CHECKED:
      return 'Conferiu de novo as condições de venda';
    case ActivityKind.SCENARIO_CHANGED:
      return 'Alterou o cenário';
    case ActivityKind.SETTINGS_CHANGED:
      return 'Alterou as configurações do grupo';
    case ActivityKind.VOTE_CAST:
      return 'Registrou um voto';
  }
}

export function bidProgressStatusLabel(progressStatus: BidProgressStatus): string {
  switch (progressStatus) {
    case BidProgressStatus.LOST:
      return 'Perdido';
    case BidProgressStatus.OUTBID:
      return 'Superado';
    case BidProgressStatus.PLACED:
      return 'Feito';
    case BidProgressStatus.PLANNED:
      return 'Planejado';
    case BidProgressStatus.WITHDRAWN:
      return 'Retirado';
    case BidProgressStatus.WON:
      return 'Arrematado';
  }
}

export function bindingLabel(limit: BindingLimit): string {
  switch (limit) {
    case BindingLimit.BOTH:
      return 'O retorno e o bolso limitam juntos';
    case BindingLimit.POCKET:
      return 'O bolso limita';
    case BindingLimit.RETURN:
      return 'O retorno limita';
  }
}

export function funnelColumnLabel(column: FunnelColumn): string {
  switch (column) {
    case FunnelColumn.BID_PLACED:
      return 'Lance feito';
    case FunnelColumn.DILIGENCE:
      return 'Diligência';
    case FunnelColumn.DISCARDED:
      return 'Descartado';
    case FunnelColumn.DISCOVERED:
      return 'Descoberto';
    case FunnelColumn.IN_ANALYSIS:
      return 'Em análise';
    case FunnelColumn.READY_TO_BID:
      return 'Pronto para lance';
    case FunnelColumn.WON:
      return 'Arrematado';
  }
}

export function funnelRuleLabel(column: FunnelColumn): string {
  switch (column) {
    case FunnelColumn.BID_PLACED:
      return 'Um lance foi registrado como feito';
    case FunnelColumn.DILIGENCE:
      return 'Os links do edital e da matrícula estão registrados';
    case FunnelColumn.DISCARDED:
      return 'A triagem rejeitou, ou um membro descartou com um motivo';
    case FunnelColumn.DISCOVERED:
      return 'Importado ou digitado, e dentro da busca salva';
    case FunnelColumn.IN_ANALYSIS:
      return 'Passou na triagem';
    case FunnelColumn.READY_TO_BID:
      return 'Sem pendência crítica, com teto, e o lance aprovado pela regra de decisão do grupo';
    case FunnelColumn.WON:
      return 'Um lance foi registrado como arrematado';
  }
}

export function dealChangeLabel(change: DealChange): string {
  switch (change) {
    case DealChange.JOINED:
      return 'Entrou no negócio';
    case DealChange.LEFT:
      return 'Saiu do negócio';
    case DealChange.MEMBER_UPDATED:
      return 'Alterou um membro';
    case DealChange.SHARE_MODE:
      return 'Alterou a divisão das cotas';
    case DealChange.TERMS:
      return 'Alterou a estrutura da compra ou a regra de saída';
  }
}

export function decisionRuleLabel(rule: DecisionRule): string {
  switch (rule) {
    case DecisionRule.EVERYONE:
      return 'Todos';
    case DecisionRule.MAJORITY_OF_PEOPLE:
      return 'Maioria das pessoas';
    case DecisionRule.MAJORITY_OF_SHARES:
      return 'Maioria das cotas';
  }
}

export function decisionSubjectLabel(subject: DecisionSubject): string {
  switch (subject) {
    case DecisionSubject.ACCEPT_OFFER:
      return 'Aceitar uma proposta de compra';
    case DecisionSubject.ENTER_AUCTION:
      return 'Dar lance neste leilão';
    case DecisionSubject.RENOVATION_OVER_BUDGET:
      return 'Gastar acima do orçamento da reforma';
    case DecisionSubject.SET_CEILING:
      return 'Definir o teto';
    case DecisionSubject.TRIAGE:
      return 'Triagem';
  }
}

export function groupProblemLabel(problem: GroupProblem): string {
  switch (problem) {
    case GroupProblem.BIDDER_COUNT:
      return 'Escolha exatamente um titular do lance';
    case GroupProblem.MEMBER_COUNT:
      return `Um negócio precisa de pelo menos ${countedText(MINIMUM_MEMBER_COUNT, 'membro', 'membros')}`;
    case GroupProblem.MISSING_CONTRIBUTION:
      return 'Todo membro precisa de um aporte máximo';
    case GroupProblem.TYPED_SHARES_TOTAL:
      return `As cotas digitadas precisam somar ${formatPercent(WHOLE_IN_BASIS_POINTS)}`;
  }
}

export function moveReasonLabel(reason: MoveReason): string {
  switch (reason) {
    case MoveReason.BID_PLACED:
      return 'Um lance foi feito';
    case MoveReason.BID_WON:
      return 'O lance venceu';
    case MoveReason.DOCUMENTS_RECORDED:
      return 'Os documentos foram registrados';
    case MoveReason.READY_FOR_BID:
      return 'Pronto para o lance';
    case MoveReason.TRIAGE_APPROVED:
      return 'Triagem aprovada';
    case MoveReason.TRIAGE_REJECTED:
      return 'Triagem rejeitada';
    case MoveReason.UNDONE:
      return 'Um membro desfez o movimento automático';
    case MoveReason.VERDICT_LOSS:
      return 'Pelas premissas do grupo, dá prejuízo já no lance mínimo';
    case MoveReason.VERDICT_RECOVERED:
      return 'O veredito mudou e o lote deixou de dar prejuízo';
    case MoveReason.VERDICT_WORTHWHILE:
      return 'Pelas premissas do grupo, vale a pena';
  }
}

export function moveCardLabel(title: string): string {
  return `Mover ${title}`;
}

export function lotStatusLabel(status: LotStatus): string {
  switch (status) {
    case LotStatus.ACTIVE:
      return 'Ativos';
    case LotStatus.ARCHIVED:
      return 'Arquivados';
  }
}

export function lotActionsLabel(title: string): string {
  return `Ações de ${title}`;
}

export function outcomeLabel(outcome: DecisionOutcome): string {
  switch (outcome) {
    case DecisionOutcome.APPROVED:
      return 'Aprovada';
    case DecisionOutcome.OPEN:
      return 'Em aberto';
    case DecisionOutcome.REJECTED:
      return 'Rejeitada';
  }
}

export function paymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case PaymentMethod.CASH:
      return 'À vista';
    case PaymentMethod.FINANCING:
      return 'Financiamento';
    case PaymentMethod.INSTALLMENTS:
      return 'Parcelado';
  }
}

export function purchaseStructureLabel(structure: PurchaseStructure): string {
  switch (structure) {
    case PurchaseStructure.ALL_ON_RECORD:
      return 'Todos os membros na matrícula';
    case PurchaseStructure.COMPANY:
      return 'Uma empresa dos membros';
    case PurchaseStructure.HOLDER_WITH_CONTRACT:
      return 'Um titular com contrato entre os membros';
  }
}

export function roleLabel(role: MemberRole): string {
  switch (role) {
    case MemberRole.BIDDER:
      return 'Titular do lance';
    case MemberRole.MEMBER:
      return 'Membro';
  }
}

export function onboardingStepLabel(stepNumber: number, stepCount: number, topic: string): string {
  return `Passo ${String(stepNumber)} de ${String(stepCount)} · ${topic}`;
}

export function rowProblemLabel(problem: RowProblem): string {
  switch (problem) {
    case RowProblem.INVALID_STATE:
      return `O estado não tem ${countedText(textLimits[TextKind.STATE].maximumLength, 'letra', 'letras')}`;
    case RowProblem.MISSING_IDENTIFIER:
      return 'Falta o número do imóvel';
  }
}

export function settingsPartLabel(part: SettingsPart): string {
  switch (part) {
    case SettingsPart.ACCOUNT_DELETION:
      return 'Excluiu a conta e saiu do grupo';
    case SettingsPart.ASSUMPTIONS:
      return 'Alterou as premissas do grupo';
    case SettingsPart.INVITATION:
      return 'Convidou uma pessoa';
    case SettingsPart.MEMBER:
      return 'Adicionou um membro';
    case SettingsPart.NAME:
      return 'Renomeou o grupo';
    case SettingsPart.REMOVAL:
      return 'Removeu um membro';
    case SettingsPart.ROLE:
      return 'Mudou o papel de um membro';
    case SettingsPart.RULE:
      return 'Alterou uma regra de decisão';
    case SettingsPart.SEARCH:
      return 'Alterou a busca salva';
  }
}

export function shareModeLabel(mode: ShareMode): string {
  switch (mode) {
    case ShareMode.EQUAL:
      return 'Cotas iguais';
    case ShareMode.PROPORTIONAL:
      return 'Proporcional ao aporte máximo';
    case ShareMode.TYPED:
      return 'Percentuais digitados';
  }
}

export function lotOrderLabel(order: LotOrder): string {
  switch (order) {
    case LotOrder.AUCTION:
      return 'leilão mais próximo';
    case LotOrder.DISCOUNT:
      return 'maior desconto';
    case LotOrder.NEWEST:
      return 'mais recentes';
    case LotOrder.PRICE:
      return 'menor preço';
    case LotOrder.RETURN:
      return 'maior retorno';
    case LotOrder.VERDICT:
      return 'veredito e praça';
  }
}

export function lotSourceLabel(source: LotSource): string {
  switch (source) {
    case LotSource.CAIXA:
      return 'CAIXA';
    case LotSource.MANUAL:
      return 'Lote incluído à mão';
  }
}

export function stageLabel(stageNumber: number): string {
  return `${String(stageNumber)}ª praça`;
}

export function taskLabel(kind: TaskKind): string {
  switch (kind) {
    case TaskKind.ADD_NOTICE_LINK:
      return 'Adicionar o edital';
    case TaskKind.ADD_PROPERTY_RECORD_LINK:
      return 'Adicionar a matrícula';
    case TaskKind.ADD_SOURCE_LINK:
      return 'Adicionar o link da fonte deste lote';
    case TaskKind.CHECK_PROPERTY_TAX:
      return 'Conferir a dívida de IPTU';
    case TaskKind.CHOOSE_PURCHASE_STRUCTURE:
      return 'Escolher a estrutura da compra com o advogado';
    case TaskKind.FILL_COST_LINE:
      return 'Preencher a linha de custo';
    case TaskKind.FILL_MONTHS_TO_SALE:
      return 'Preencher os meses até a venda';
    case TaskKind.FILL_SALE_PRICE:
      return 'Preencher o preço de venda';
    case TaskKind.FIX_PURCHASE_GROUP:
      return 'Acertar o grupo de compra';
    case TaskKind.RECHECK_SALE_TERMS:
      return 'Conferir de novo as condições de venda';
    case TaskKind.RECORD_AUCTION_DATES:
      return 'Registrar as datas do leilão';
    case TaskKind.REQUEST_REVIEW:
      return 'Pedir uma revisão profissional';
    case TaskKind.RESOLVE_CONCERN:
      return 'Resolver o problema';
    case TaskKind.RESOLVE_SOURCE_CONFLICT:
      return 'Decidir o valor que a última lista contradiz';
  }
}

export function taskEffectLabel(effect: TaskEffect): string {
  switch (effect) {
    case TaskEffect.BID_CEILING:
      return 'o teto de lance';
    case TaskEffect.EVIDENCE:
      return 'a evidência do lote';
    case TaskEffect.GROUP_SHARES:
      return 'as cotas do grupo';
    case TaskEffect.PROFIT:
      return 'o lucro';
    case TaskEffect.READY_TO_BID:
      return 'a ida para Pronto para lance';
  }
}

export function verdictLabel(verdict: Verdict): string {
  switch (verdict) {
    case Verdict.AT_RISK:
      return 'Risco a pesar';
    case Verdict.BELOW_TARGET:
      return 'Abaixo do alvo';
    case Verdict.INCOMPLETE:
      return 'Faltam dados';
    case Verdict.LOSS:
      return 'Prejuízo';
    case Verdict.WORTHWHILE:
      return 'Vale a pena';
  }
}
