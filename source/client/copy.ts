import type { Task } from "#source/domain/tasks.ts";
import { BidStatus, PaymentMethod } from "#source/domain/bid.ts";
import { BoardColumn } from "#source/domain/board.ts";
import { CostLineKind } from "#source/domain/cost-line.ts";
import {
  DebtKind,
  DebtLikelihood,
  DebtPayer,
  DebtPeriod,
  DebtStatus,
  LikelihoodReason,
} from "#source/domain/debt.ts";
import { DecisionRule, DecisionSubject } from "#source/domain/decision.ts";
import { SaleType } from "#source/domain/diligence.ts";
import { PropertyKind } from "#source/domain/lot.ts";
import {
  NoticeKind,
  RecordAlert,
  RecordFlag,
  RiskLevel,
  SaleObject,
} from "#source/domain/record-reading.ts";
import { Acceptance, Occupancy } from "#source/domain/sale-terms.ts";
import { ScenarioCase } from "#source/domain/scenario-cases.ts";
import { TaskKind } from "#source/domain/tasks.ts";
import { Verdict } from "#source/domain/verdict.ts";

export const copy = {
  activeFilters: "Filtros ativos",
  activityTitle: "O que mudou",
  addComparable: "Registrar o anúncio",
  addCostLine: "Adicionar uma linha",
  addDebt: "Registrar uma dívida",
  addMember: "Adicionar membro",
  addOpportunity: "Adicionar um lote à mão",
  addReview: "Registrar uma revisão profissional",
  address: "Endereço",
  afterAuction: "Depois do arremate",
  afterAuctionNote:
    "Os prazos são os que o curso ensina. Confira cada um no edital e com o advogado. Os dias úteis não descontam feriados.",
  aggregateItemized: "Detalhado",
  aggregateLeft: "Falta detalhar",
  aggregateTotal: "A detalhar",
  allGroups: "Todos os grupos",
  amount: "Valor",
  annualizedReturn: "Retorno ao ano",
  answerAgainst: "Não",
  answerFor: "Sim",
  anyChoice: "Todos",
  anyColumn: "Qualquer coluna",
  anyCount: "Qualquer",
  anyKind: "Qualquer tipo",
  applyFilters: "Aplicar filtros",
  appraisal: "Avaliação",
  appraisalDate: "Data do laudo de avaliação (leilão judicial)",
  appraisalShare: "Preço de venda estimado (% da avaliação)",
  area: "Área privativa",
  assumedBrokerage: "Corretagem (% da venda)",
  assumedCommission: "Comissão do leiloeiro (% do lance)",
  assumedCondominiumFee: "Condomínio por mês (R$)",
  assumedDeed: "Escritura e registro (R$)",
  assumedDocuments: "Certidões e documentos (R$)",
  assumedEviction: "Desocupação, acordo ou advogado, se o imóvel não estiver desocupado (R$)",
  assumedEvictionFees: "Custas e notificações da desocupação, se não estiver desocupado (R$)",
  assumedIncomeTax: "Imposto de renda sobre o ganho (%)",
  assumedLegalAdvisory: "Assessoria jurídica (% do lance)",
  assumedPropertyTax: "IPTU por mês (R$)",
  assumedRenovation: "Reforma por lote, quando o lote não tem área (R$)",
  assumedRenovationPerSquareMeter: "Reforma por m² (R$)",
  assumedTransferTax: "ITBI (% do lance)",
  assumptions: "Premissas do grupo",
  assumptionsCityPrices:
    "Preço de venda do m² por cidade ou por bairro. Deixe o bairro vazio para valer na cidade toda. O preço do bairro vale mais que o da cidade, e quando o lote tem área vale o menor entre este preço e a parte da avaliação.",
  assumptionsHelp:
    "O Knockdown usa estes valores em todo lote que ainda não tem o seu, como hipótese. O que alguém digitar no lote vale mais que a premissa. Um campo vazio usa o padrão do sistema mostrado nele: a comissão padrão é zero na venda direta da CAIXA e o condomínio padrão é zero fora de apartamentos. Os cards só andam sozinhos pelo veredito depois que o grupo salva a sua meta de retorno.",
  attachmentCount: "Penhoras na matrícula",
  auctionDatesPending: "Sem data de leilão",
  auctionStage: "Praça",
  auctionWindow15: "Em 15 dias",
  auctionWindow30: "Em 30 dias",
  auctionWindow7: "Em 7 dias",
  auctioneer: "Leiloeiro",
  author: "Registrado por",
  automaticAuthor: "Knockdown",
  automationPaused: "Automação pausada",
  automationPausedNote:
    "o Knockdown não move cards sozinho até o grupo salvar o alvo, a triagem por voto continua valendo",
  automationPausedShort: "o Knockdown não move cards sozinho até o grupo salvar o alvo.",
  awaitingMyVote: "Só os lotes esperando meu voto",
  awaitingMyVoteChip: "Esperando meu voto",
  backToList: "Voltar ao visual atual",
  bidAboveCeiling: "Este lance está acima do teto do grupo.",
  bidAmount: "Lance",
  bidLimit: "Lance limite",
  bidShare: "Parcela do lance",
  bidStatus: "Situação",
  bidder: "Titular do lance",
  bidderPending: "Ainda sem titular",
  bids: "Meus lances",
  bidsAbove: "acima do teto aprovado",
  bidsAboveCeiling: "Lances acima do teto do grupo",
  bidsBelow: "abaixo do teto aprovado",
  bidsCards: "Cartões",
  bidsCash: "pagamento à vista",
  bidsDeposit: "Caução",
  bidsExampleSnapshot:
    "Preço de venda então R$ 132.000,00 · meses até a venda 12 · custo total então R$ 110.600,00 · lucro estimado R$ 21.400,00 · retorno sobre o custo 19,35% · teto aprovado então R$ 62.000,00",
  bidsFinancing: "financiamento",
  bidsGroupValue: "Valor do grupo",
  bidsHow:
    "O Knockdown não envia, não paga e não dá lance: quem registra no site do leiloeiro é o titular do lance.",
  bidsHowTitle: "Como isto funciona",
  bidsInstallments: "parcelado",
  bidsMyPart: "Minha parte",
  bidsNever: "o Knockdown nunca envia um lance",
  bidsOpenLot: "abrir lote",
  bidsRecorded: "registrado em",
  bidsRegister: "Registrar lance",
  bidsRegisterGap: "Registrar lance ainda não tem rota na API.",
  bidsReview: "rever com o grupo",
  bidsSnapshot: "Instantâneo do lance",
  bidsTable: "Tabela",
  bidsWon: "arrematado",
  blankChoice: "Não informado",
  board: "Quadro",
  boardColumn: "Coluna do quadro",
  breakEvenNote: "Cálculos sobre hipóteses. São limites, não recomendações.",
  breakEvenTitle: "Pontos de equilíbrio",
  buyerDebts: "Dívidas que o comprador paga",
  calculationPending: "Não calculado",
  cancel: "Cancelar",
  cancelBid: "Voltar sem registrar",
  cardsMoved: "Cards movidos",
  cardsView: "Cartões",
  cashBeforeSale: "Caixa antes da venda",
  ceiling: "Teto do grupo",
  chanceLow: "Chance baixa",
  chanceMedium: "Chance média",
  changeRecordReading: "Registrar o que a matrícula e o edital dizem",
  changeSaleTerms: "Alterar as condições de venda",
  changedParts: "Mudou",
  checkTab: "Conferir",
  checkTheForm: "Confira o formulário",
  checkThisPart: "Confira esta parte do formulário:",
  checkedAgain: "Conferido de novo, nada mudou",
  checklist: "Checklist de diligência",
  cities: "Cidades, separadas por vírgula",
  city: "Cidade",
  clashingLots: "Mesmo horário de leilão que",
  clearFilters: "Limpar",
  clearSearch: "Limpar busca",
  close: "Fechar",
  commissionRule: "Regra da comissão",
  comparableArea: "Área (m²)",
  comparableLink: "Link do anúncio",
  comparableObservedOn: "Data da consulta",
  comparablePrice: "Preço pedido (R$)",
  comparableReach: "Onde fica",
  comparables: "Comparáveis de mercado",
  comparablesEmpty:
    "Nenhum anúncio registrado. Procure na OLX e nos portais, primeiro no mesmo condomínio, depois na mesma rua e no mesmo bairro, com tipo e área parecidos.",
  comparablesNeedArea: "Informe a área do lote para sugerir um preço de venda.",
  comparablesNew: "Registrar um anúncio",
  comparablesWeak:
    "Com menos de 3 anúncios a mediana é fraca. Registre mais antes de confiar nela.",
  confirmBid: "Registrar o lance dado",
  confirmedInputs: "Entradas do cenário confirmadas na decisão",
  continue: "Continuar",
  contractBalance: "Saldo do contrato, se for leilão de direitos (R$)",
  costGroup: "Grupo de custo",
  costRise: "Custos podem subir",
  costSheet: "Planilha de custos",
  coveredAssumptions: "Hipóteses cobertas",
  createGroup: "Criar o grupo",
  criticalTasksOpen: "Pendências críticas abertas",
  crossOriginRefused: "Pedidos de outro site não podem alterar dados.",
  currentGroup: "Grupo atual",
  dealTerms: "Estrutura da compra e regra de saída",
  debtKind: "Tipo de dívida",
  debtLikelihood: "Chance de ficar com o comprador",
  debtList: "Dívidas",
  debtPayer: "Quem paga, uma hipótese até um advogado revisar",
  debtStatus: "Situação",
  debtYear: "Ano",
  debtorNotified: "Extrajudicial: o devedor foi intimado para purgar a mora?",
  debtorToldOfDates: "Extrajudicial: o devedor foi avisado das datas do leilão?",
  decideTab: "Decidir",
  decisionRules: "Regras de decisão",
  declaredDebts: "Dívidas que o edital declara",
  defaultsNotice:
    "Os vereditos usam os valores padrão do sistema, e os cards ainda não andam sozinhos por eles. Ajuste as premissas e salve a meta de retorno do grupo.",
  deposit: "Caução",
  description: "Descrição",
  digestAuctions: "Praças nos próximos 7 dias",
  digestBelowTarget: "abaixo do alvo",
  digestNextStage: "valem só na próxima praça",
  digestNow: "valem a pena agora",
  digestTitle: "Resumo de hoje",
  digestWorthwhile: "valem a pena",
  digestsEmailed: "Resumos enviados por e-mail",
  discount: "Desconto",
  district: "Bairro",
  districtAboveWarning:
    "A avaliação da CAIXA deste lote está bem acima da dos vizinhos. A estimativa de venda pela avaliação pode estar alta.",
  districtAppraisal: "Avaliação da CAIXA deste lote",
  districtLots: "lotes",
  districtMedian: "mediana do bairro",
  documents: "Documentos",
  dossier: "Dossiê",
  dossierBy: "por",
  dossierCommission: "Comissão",
  dossierDates: "Datas",
  dossierDisclaimer:
    "Cálculo sobre as hipóteses do grupo. Não é recomendação, laudo, parecer jurídico ou tributário.",
  dossierEmpty: "Este lote ainda não tem endereço para montar o dossiê.",
  dossierExampleCommission: "5% do lance, pago pelo arrematante",
  dossierExampleDates: "1ª 27/02 · 2ª 12/03, 16:00",
  dossierExampleDatesWide: "1ª praça 27/02 · 2ª praça 12/03, 16:00",
  dossierExampleFinancing: "não confirmado",
  dossierExampleFinancingWide: "não confirmado para este lote",
  dossierExampleGroup:
    "3 sócios em cotas iguais · aportes máximos R$ 40.000,00, R$ 30.000,00 e R$ 50.000,00 · teto do bolso R$ 90.000,00",
  dossierExampleGroupName: "Aracaju",
  dossierExampleOccupancy: "desocupado: relato, sem vistoria",
  dossierExampleParking: "1 vaga coletiva",
  dossierExamplePendingLawyer:
    "advogado · quem paga os débitos e a estrutura de compra (a definir)",
  dossierExamplePendingRecord:
    "crítica · adicionar o link da matrícula, bloqueia “pronto para lance”",
  dossierExamplePendingTax: "crítica · IPTU do exercício ausente, o resultado não é calculado",
  dossierExamplePendingTaxRate: "contador · alíquota do ganho (15,00% é hipótese)",
  dossierExampleRecord: "matrícula 14.882",
  dossierExampleType: "2 dorm. (1 suíte)",
  dossierExampleTypeWide: "2 dormitórios (1 suíte)",
  dossierExampleVersion: "versão 3",
  dossierFinancing: "Financiamento / FGTS",
  dossierGeneratedBy: "gerado em",
  dossierGroupNote:
    "o teto aprovado é um número congelado: se uma premissa mudar, o dossiê mostra o calculado ao lado e o grupo vota de novo.",
  dossierGroupTitle: "Grupo e teto",
  dossierGroupWord: "Grupo",
  dossierHistory: "Histórico de versões",
  dossierHypothesis: "cálculo sobre hipóteses",
  dossierKind: "Tipo",
  dossierMaximumBid: "Maior lance para o alvo",
  dossierMode: "Modalidade",
  dossierOccupancy: "Ocupação",
  dossierPending: "Pendências e revisões",
  dossierPremises: "Premissas usadas",
  dossierPremisesNote: "cada valor com a sua origem",
  dossierPrint: "imprime em A4",
  dossierPrintNote:
    "Na impressão o dossiê sai claro, papel branco e tinta preta, com a mesma estrutura. O tema é da tela, não do papel.",
  dossierResults: "Resultados e pontos de equilíbrio",
  dossierResultsNote: "fórmulas com os números dentro",
  dossierReturn: "Retorno sobre o custo",
  dossierSheetNote: "um item por linha, com a fórmula à vista",
  dossierTarget: "Alvo do grupo",
  dossierVerdictNote: "calculado na",
  downloadCosts: "Baixar a planilha de custos",
  dropHere: "Soltar aqui",
  dueOn: "até",
  editCostLine: "Editar ou remover esta linha",
  elevatorChip: "Com elevador",
  email: "E-mail",
  emptyActivity: "Nada aconteceu sozinho ainda.",
  emptyBids: "Nenhum lance registrado ainda.",
  emptyDebts: "Nenhuma dívida registrada ainda.",
  emptyFilteredLots: "Nenhum lote atende a esses filtros.",
  emptyGroups: "Crie um grupo para acompanhar lotes com seus sócios.",
  emptyOpportunities:
    "Ainda não há lotes. Importe a lista da CAIXA de um estado ou adicione um lote à mão.",
  emptyReviews: "Nenhuma revisão registrada ainda.",
  enterWithInvite: "Entrar com convite",
  estimatedSale: "Venda estimada",
  evidence: "Evidência",
  exampleAlertDocument:
    "Alerta: documento do lote 0188 trocado, com matrícula nova registrada por Rafael S. e sem link.",
  exampleAlertPrice:
    "Alerta: preço mínimo do lote 0231 mudou de R$ 82.000,00 para R$ 80.500,00, por Ana P.. O veredito foi recalculado.",
  exampleAlertTerms:
    "Alerta: termos do lote 0302 mudaram, com a 2ª praça em 20/03 no lugar de 19/03, por Ana P.. Tarefa de conferência aberta.",
  exampleBidShare: "R$ 26.185,60",
  exampleCash: "R$ 37.376,97",
  exampleChanged: "3",
  exampleContribution: "R$ 40.000,00",
  exampleMark: "Exemplo",
  exampleNew: "42",
  exampleRejected: "1",
  exampleRemoved: "2",
  exampleRole: "Admin",
  exampleShare: "33,33%",
  exitRule: "Regra para sair antes da venda",
  failedHelp:
    "O Knockdown encontrou um erro e parou. Tente de novo e, se falhar outra vez, os logs do Worker no painel da Cloudflare mostram a causa.",
  failedTitle: "Este pedido não terminou",
  fgtsAcceptance: "FGTS",
  fieldHistory: "Todas as versões deste valor",
  fileLine: "Linha",
  filterApartment: "Apartamento",
  filterArea: "Área",
  filterAuctionDays: "Leilão em até (dias)",
  filterBathrooms: "Banheiros",
  filterBedrooms: "Quartos",
  filterElevator: "Só com elevador",
  filterGroundFloor: "Só térreo",
  filterGroupAuction: "Local e leilão",
  filterGroupProperty: "Imóvel",
  filterGroupValues: "Valores",
  filterGroupVerdict: "Veredito e quadro",
  filterKeepUnknown: "Incluir os lotes em que esse dado não foi informado",
  filterKeepUnknownHelp:
    "Vale para quartos, banheiros, andar, elevador, área, desconto e data do leilão. A lista da CAIXA não informa banheiros nem elevador, então sem esta opção esses filtros escondem os lotes que ninguém preencheu.",
  filterLots: "Filtrar a lista",
  filterMaximumArea: "Área máxima",
  filterMaximumPrice: "Preço máximo",
  filterMinimumArea: "Área mínima",
  filterMinimumDiscount: "Desconto mínimo (%)",
  filterMinimumPrice: "Preço mínimo",
  filterPrice: "Preço",
  filterPrice120: "R$ 120 mil",
  filterPrice200: "R$ 200 mil",
  filterPrice80: "R$ 80 mil",
  filterSearch: "Lote, bairro ou matrícula",
  filterTwoBedrooms: "Quartos: 2 ou mais",
  filterUpTo: "Valor até",
  filterVerdictAll: "Veredito: todos",
  filterWeek: "Leilão em 7 dias",
  filters: "Filtros",
  financingAcceptance: "Financiamento",
  fine: "Multa",
  floor: "Andar",
  foreignListHelp:
    "O Knockdown procura uma linha de cabeçalho com estas colunas, em qualquer ordem:",
  foreignListTitle: "Este arquivo não é uma lista da CAIXA",
  formula: "Fórmula",
  generatedBy: "Gerado por",
  gridLayout: "Ver em grade",
  groundFloor: "Térreo",
  groupCeiling: "Teto de lance do grupo",
  groupCeilingHelp: "menor entre o teto de retorno (R$ 78.930,57) e o do bolso, o bolso prende",
  groupCeilingValue: "R$ 56.425,89",
  groupCreated: "Grupo criado",
  groupDecisions: "Decisões do grupo",
  groupDecisionsNote: "cada voto guarda a regra em vigor",
  groupEdit: "Editar grupo",
  groupEditGap: "Editar o grupo ainda não tem tela ligada à API.",
  groupEmpty: "Este grupo ainda não tem sócios além de quem criou.",
  groupExampleAdmin: "Aracaju",
  groupExampleMember: "Família Silva",
  groupExampleMetaAdmin: "3 sócios · 293 lotes · importação hoje, 06:00",
  groupExampleMetaMember: "2 sócios · 41 lotes · sem importação própria",
  groupInvite: "Convidar por e-mail",
  groupInvitePending: "Convites pendentes · 1",
  groupInviteSample: "claudio@exemplo.com",
  groupInviteSampleHelp: "convite enviado hoje · ainda não aceitou",
  groupLead:
    "3 sócios · cotas iguais (33,33% cada) · 4 lotes com lance · 1 arrematado · admin: Rafael S.",
  groupLimitHelp: "falta R$ 7.376,96 para a cota dela no lance aprovado",
  groupLimitName: "Ana P.",
  groupLimitTitle: "Quem limita",
  groupMembersNote: "as cotas somam R$ 78.556,78 ao centavo · maior resto pela ordem de entrada",
  groupMembersRule: "só o admin edita o grupo, convida e remove membros",
  groupMembersSee: "todos veem os valores uns dos outros",
  groupMetricsExample: "Valores de exemplo. Meta de lances acima do teto: zero.",
  groupName: "Nome do grupo",
  groupPocket: "Teto do bolso",
  groupPocketHelp: "o maior negócio que os aportes cobrem",
  groupPocketHelpWide: "o maior negócio que os aportes máximos cobrem, em cotas iguais",
  groupPocketValue: "R$ 90.000,00",
  groupRenovationExample: "R$ 200/m²",
  groupReviewAccountant: "contador: alíquota do ganho (15% hoje, hipótese)",
  groupReviewLawyer: "advogado: quem paga os débitos e a estrutura de compra",
  groupReviewsTitle: "Revisões que faltam",
  groupRoleAdmin: "Admin",
  groupRoleMember: "Sócio",
  groupSettings: "Membros e premissas",
  groupShareNote:
    "mudar o alvo de 20% para 25% derruba o teto do lote 0231 de R$ 78.930,57 para R$ 74.430,21",
  groupTitlePrefix: "Grupo",
  groups: "Grupos",
  heldNote:
    "Os movimentos automáticos deste card estão parados até um membro avançá-lo ou retomá-los.",
  history: "Histórico",
  identification: "Identificação",
  import: "Importar",
  importAfterFirst: "Depois da primeira execução, o resultado aparece em O que mudou.",
  importChanged: "alterados",
  importDailyActive: "Ativa, todo dia às 06:00 de Brasília",
  importDailyTitle: "Download diário da lista da CAIXA",
  importException: "exceção",
  importFile: "Arquivo da lista da CAIXA",
  importFormat: "Ver o formato esperado",
  importFormatHelp: "12 colunas · o cabeçalho é validado antes de gravar",
  importHeadChanged: "Alterados",
  importHeadNew: "Novos",
  importHeadNote: "Observações",
  importHeadOut: "Fora",
  importHeadRejected: "Rejeitados",
  importHeadStatus: "Situação",
  importHeadWhen: "Quando",
  importLast: "Última execução",
  importLastDone: "Concluída",
  importLastMeta: "concluída em 3,4 s · download da CEF: ok · cabeçalho válido · 12 colunas lidas",
  importLastRead: "cabeçalho válido · 12 colunas lidas",
  importLastSource: "download da CEF: ok",
  importLastWhen: "Hoje, 06:00",
  importLinkGap: "Colar o link da lista ainda não tem rota na API.",
  importMailOff: "Desligado",
  importMailSummary: "Resumo diário por e-mail",
  importManual: "Importar manualmente",
  importManualNote:
    "A importação automática continua sendo o padrão. O envio manual é exceção: corrige uma falha do dia ou traz um estado que não veio.",
  importManualTitle: "Importação manual",
  importNew: "novos",
  importOut: "fora da lista",
  importPasteLink: "Colar o link da lista",
  importPasteLinkHelp: "para quando ela já está aberta no navegador",
  importProgress: "Enviando a lista em partes",
  importRejected: "rejeitado",
  importRejectedDetail:
    "coluna “valor de avaliação”: valor não numérico, nenhum dado foi preenchido",
  importRejectedLine: "linha 1.284",
  importRejectedTitle: "Linhas rejeitadas hoje · 1",
  importResult: "Resultado da importação",
  importRuns: "Execuções",
  importRunsCount: "5 execuções nos últimos 7 dias",
  importSchedule: "automática, todo dia às 06:00 de Brasília",
  importSendFile: "Enviar a lista da CAIXA (.csv)",
  importSendFileHelp: "por estado · o arquivo que você baixou",
  importStoppedHelp:
    "As partes já enviadas foram salvas. Envie o mesmo arquivo de novo para terminar. Os lotes que já estão no Knockdown não se repetem.",
  importStoppedTitle: "A importação parou no meio",
  importTransaction:
    "A importação é uma transação: uma parte que falha não escreve nada, e as partes já salvas continuam válidas. Nenhum valor é adivinhado.",
  importUnchanged: "sem mudança",
  importWaitingFirst: "Aguardando 1ª execução",
  importations: "Importações",
  incomeTaxNote:
    "O IR incide sobre o ganho sem abater condomínio, IPTU e desocupação. Pode haver isenção: único imóvel vendido por até R$ 440 mil sem outra venda em cinco anos, vendas de até R$ 35 mil no mês, ou o valor reinvestido em outro imóvel residencial em 180 dias. Confirme com um contador.",
  interest: "Juros",
  inviteEmpty:
    "Nenhum convite encontrado nesta conta. Confira o e-mail do convite ou peça ao admin que reenvie.",
  inviteGap: "Convite por e-mail e entrada com convite ainda não têm rota na API.",
  inviteText:
    "Convites são enviados por e-mail por um sócio de um grupo. Abra o link recebido para aceitar. Não existe código público para entrar.",
  join: "Entrar neste negócio",
  kind: "Tipo de imóvel",
  kinds: "Tipos de imóvel",
  label: "Nome",
  latestListMissing: "Fora da última lista",
  layoutChoice: "Forma de mostrar os lotes",
  legendPlaced: "colocado: lance enviado, aguardando resultado",
  legendPlanned: "planejado: ainda não colocado",
  legendWithdrawn: "retirado: saiu da disputa",
  legendWon: "ganho: arrematado",
  limitingMember: "Limita o grupo",
  link: "Link",
  listAvailable: "A lista pode ser baixada sem upload",
  listLayout: "Ver em lista",
  listRefused: "A CAIXA recusou o download. Continue enviando o arquivo à mão",
  loading: "Carregando…",
  locationPending: "Localização pendente",
  lot: "Lote",
  lotActivity: "Tudo o que foi registrado neste lote",
  lotApproveCeiling: "Aprovar outro teto",
  lotBids: "Lances deste lote",
  lotBusinessNote: "Cada negócio tem seus próprios participantes, com teto, cota e papel.",
  lotBusinessTitle: "NEGÓCIO: QUEM ENTROU",
  lotCeilingToday: "Teto calculado hoje",
  lotCeilingTodayNote: "R$ 56.425,89 · igual ao aprovado desde a importação de hoje",
  lotCheckDebts: "Verificar débitos",
  lotCheckDocuments: "DOCUMENTOS",
  lotCheckEvidence: "VALORES E EVIDÊNCIA",
  lotCheckHistory: "HISTÓRICO",
  lotCheckMembers: "ALTERAÇÕES DE MEMBROS",
  lotCheckRecord: "Verificar matrícula",
  lotCheckVersions: "VERSÕES DOS TERMOS DE VENDA",
  lotComparablesLabel: "COMPARÁVEIS NO BAIRRO",
  lotCondoArrears: "Condomínio em atraso",
  lotDebtsLabel: "DÉBITOS",
  lotDocumentNote: "O Knockdown guarda o endereço do edital e quem o registrou, não o PDF.",
  lotDocuments: "Documentos",
  lotEmpty: "Este lote ainda não tem endereço nem dados para decidir.",
  lotExampleCheck1: "Ausente · Link da matrícula · fonte: falta o link, tarefa crítica",
  lotExampleCheck2:
    "Não confirmado · Débitos de IPTU e condomínio · fonte: sem verificação, a cargo de Rafael S.",
  lotExampleCheck3:
    "Confirmado · Edital e datas da CAIXA · fonte: link original, registrado por Ana P. em 28/02",
  lotExampleCheck4:
    "Não confirmado · Ocupação do imóvel · fonte: declarada pelo leiloeiro, sem visita",
  lotExampleConfirmed: "8 de 12 confirmados",
  lotExampleMemberAna: "Ana P. · sócia",
  lotExampleMemberAnaDetail: "teto R$ 30.000,00 · cota 33,33%",
  lotExampleMemberOut: "Cláudio D. · fora deste negócio",
  lotExampleMemberOutDetail: "não entrou, então não vota nem aporta aqui",
  lotExampleMemberRafael: "Rafael S. · titular deste negócio",
  lotExampleMemberRafaelDetail: "teto R$ 40.000,00 · cota 33,33%",
  lotExampleState: "Exemplo de estado, valores ilustrativos.",
  lotExampleValues: "Valores ilustrativos.",
  lotFacts: "Dados do lote e suas evidências",
  lotManualChecks: "VERIFICAÇÕES MANUAIS",
  lotNoticeDocument: "Edital do leilão",
  lotNoticeSource: "link original da CAIXA · registrado por Ana P. em 28/02",
  lotOpenOriginal: "Abrir no site original",
  lotOpenTask: "Abrir tarefa",
  lotPage: "Lote",
  lotPhoto: "Foto da CAIXA de",
  lotPocketCheck: "Cabe no bolso?",
  lotPocketCheckValue: "sim: prende o sócio 2",
  lotPropertyTaxDebt: "IPTU do exercício",
  lotRecheckTerms: "pedir nova conferência dos termos de venda",
  lotRegisterBid: "Registrar lance",
  lotRegisterGap: "Registrar lance ainda não tem rota nesta tela.",
  lotRulerNote: "arraste o martelo ou use ← → (R$ 100) e Page Up/Down (R$ 1.000)",
  lotRulerTitle: "Régua do negócio",
  lotSimulated: "simulação · não registra lance",
  lotSimulatedBid: "Lance simulado",
  lotSimulatedBidValue: "R$ 56.425,89",
  lotSimultaneousText: "Só um lance pode vencer por vez. Escolha qual dos dois o grupo quer.",
  lotSimultaneousTitle: "Outro leilão do mesmo horário",
  lotSourceCaixa: "Fonte: CAIXA",
  lotStatus: "Situação do lote",
  lotVerdictHeading: "VEREDITO · CÁLCULO SOBRE HIPÓTESES",
  lotWarningExample:
    "Vale a pena só na 2ª praça, em 19/03. O lance mínimo dessa praça passa R$ 9.830,00 do lance máximo para a meta.",
  lots: "Lotes",
  lotsAutomaticImport: "importação automática hoje, 06:00",
  lotsAutomationPaused:
    "Automação pausada: o Knockdown não move cards sozinho até o grupo salvar o alvo.",
  lotsBelowTarget: "abaixo do alvo",
  lotsChanged: "Alterados",
  lotsChangedCount: "alterados",
  lotsChecked: "Lotes conferidos",
  lotsCreated: "Novos",
  lotsDelisted: "Saíram da lista",
  lotsDelistedCount: "fora da lista",
  lotsEmptySearch: "Nenhum lote encontrado",
  lotsEmptySearchHelp:
    "A busca considera nome, bairro e matrícula. Tente outro termo ou limpe a busca para ver todos os lotes.",
  lotsLaterStage: "valem só na próxima praça",
  lotsMinimum: "Mínimo",
  lotsMissingAmount: "-",
  lotsNewCount: "novos",
  lotsPhraseIdealFraction: "fração ideal no edital, bloqueia o veredito até revisão de advogado",
  lotsPhraseMissingTax: "falta o IPTU do exercício",
  lotsRejectedCount: "recusado",
  lotsSaveTarget: "Salvar alvo do grupo",
  lotsSeeWhatChanged: "ver o que mudou",
  lotsShowMore: "Mostrar mais",
  lotsSkipped: "Fora da busca salva",
  lotsSortBy: "Ordenar por: veredito e praça",
  lotsSummaryAuctions: "Praças em 7 dias",
  lotsToday: "Resumo de hoje",
  lotsUnchanged: "Sem mudança",
  lotsWideAuctions: "Praças nos próximos 7 dias",
  lotsWorthNow: "valem a pena agora",
  lotsWorthwhile: "Lotes que valem a pena",
  markFromText: "Marcar pelo texto",
  maximumBid: "Maior lance",
  maximumBidForTarget: "Lance máximo para a meta:",
  maximumContribution: "Aporte máx.",
  maximumPrice: "Preço máximo",
  medianDecision: "Tempo do import à decisão do grupo",
  member: "Membro",
  memberAdded: "Membro adicionado ao grupo",
  memberMoneyGap: "Aporte, participação, parcela, caixa e falta ainda não vêm da API.",
  members: "Membros",
  menu: "Menu",
  metric: "Item",
  minimumBid: "Lance mínimo",
  minimumDiscount: "Desconto mínimo",
  missingInput: "Não calculado, falta",
  missingPageHelp: "Esta página não existe ou é de outro grupo.",
  missingPageTitle: "Não encontrado",
  monthsColumn: "Meses",
  monthsToSale: "Meses até a venda",
  mortgageCreditorNotified: "O credor da hipoteca foi intimado?",
  move: "Mover",
  moveTo: "Mover para",
  myGroups: "Meus grupos",
  myGroupsHelp:
    "O grupo atual aparece marcado, e é nele que o quadro e os lotes mostram os números.",
  myShare: "Minha cota",
  navigation: "Navegação",
  neededReviews: "Revisões que este lote precisa",
  needsLawyer: "Precisa de advogado",
  neverAdvises: "NÃO DÁ PARECER",
  neverAdvisesText: "advogado e contador são registrados por um sócio, com nome e escopo",
  neverBids: "NÃO DÁ LANCE",
  neverBidsText: "o titular registra o lance depois que ele acontece, no site do leiloeiro",
  neverHoldsMoney: "NÃO GUARDA DINHEIRO",
  neverHoldsMoneyText: "o dinheiro fica na conta que o grupo escolher, fora do produto",
  newGroup: "Criar grupo",
  newLots: "novos",
  nextAuction: "Próximo leilão",
  nextPage: "Próxima",
  note: "Observação",
  noticeKind: "Tipo de edital",
  noticeLink: "Link do edital",
  numberAbsent: "Ausente",
  numberAbsentText: "vira “não calculado”",
  numberClassLead: "Antes de acreditar, veja a forma.",
  numberClassTitle: "OS NÚMEROS TÊM CLASSE",
  numberConfirmed: "Confirmado",
  numberConfirmedText: "tem fonte, autor e data",
  numberUnconfirmed: "Não confirmado",
  numberUnconfirmedText: "relato, premissa ou padrão",
  occupancy: "Ocupação declarada",
  onboardingInvite: "Ana P. Ribeiro te convidou por e-mail em 12/03.",
  onboardingNext: "O QUE VEM DEPOIS",
  onboardingNextGroupsName: "Você só vê os seus grupos",
  onboardingNextGroupsNote:
    "cada lote é uma oportunidade, com edital, matrícula e evidência por valor",
  onboardingNextNumbersName: "Cada número tem classe",
  onboardingNextNumbersNote: "e o veredito diz a regra do grupo e o preço em que foi calculado",
  onboardingNextStartName: "O primeiro passo destrava tudo",
  onboardingNextStartNote:
    "sem premissas salvas, todo veredito fica incompleto e a automação não move card",
  onboardingNextWarning:
    "Com as premissas vazias, os 293 lotes apareceram como “incompleto” e nenhum card se move.",
  onboardingNextWarningTitle: "por que o passo 4 importa",
  onboardingStep: "PASSO 1 DE 4 · IDENTIDADE",
  onboardingStepFour: "O primeiro passo",
  onboardingStepOne: "Você no grupo",
  onboardingStepThree: "Como ler os números",
  onboardingStepTwo: "O que você vê",
  onboardingText:
    "Seu acesso é a sua conta Google, não há senha para criar. Você vê só os lotes deste grupo: o Knockdown não tem página pública e ninguém de fora vê estes números.",
  openAssumptions: "Ajustar as premissas",
  openGroups: "Abrir seus grupos",
  openListing: "Ver anúncio",
  openMap: "Ver no mapa",
  outsideDeal: "Fora deste negócio",
  pages: "Páginas",
  parkingSpaces: "Vagas",
  partOfAggregate: "Parte da linha a detalhar",
  paymentMethod: "Forma de pagamento",
  paymentRules: "Regras de pagamento",
  perSquareMeter: "/m²",
  perYear: "ao ano",
  pilotMetrics: "Métricas do piloto",
  plannedBid: "Lance planejado",
  pocketBidLimit: "Lance máximo pelo bolso",
  pocketCeiling: "Teto pelo bolso",
  previousPage: "Anterior",
  price: "Preço",
  pricePending: "Preço pendente",
  pricePerSquareMeter: "Preço do m² (R$)",
  principal: "Principal",
  productName: "Knockdown",
  profession: "Profissão",
  professionalName: "Nome do profissional",
  professionalReviews: "Revisões profissionais",
  profit: "Lucro",
  profitShare: "Parte do lucro",
  propertyNumber: "Número do imóvel",
  propertyRecordLink: "Link da matrícula",
  propertyTaxSteps:
    "Ainda não há conexão com a prefeitura. Consulte o imóvel no portal da prefeitura e registre cada ano com o principal, a multa e os juros.",
  purchaseStructure: "Estrutura da compra",
  purchaseStructurePending: "Pendente até um advogado revisar",
  quickTriage: "Lotes triados em até dois dias depois da importação",
  rate: "Taxa",
  reason: "Motivo",
  recordBid: "Registrar o lance",
  recordClear: "Nenhum alerta com o que foi registrado da matrícula e do edital.",
  recordDebt: "Registrar a dívida",
  recordFlags: "Também aparece na matrícula",
  recordReading: "Matrícula e edital",
  recordReview: "Registrar a revisão",
  recordRisk: "Risco geral",
  recordRiskPill: "Matrícula",
  recordText: "Texto da matrícula",
  recordTextHelp:
    "Cole o texto da matrícula e toque em Marcar pelo texto. As marcações são sugestões: confira antes de salvar.",
  referenceDate: "Data de referência",
  registrationNumber: "Número de registro",
  rejectedLots: "recusado",
  rejectedRows: "Linhas não lidas",
  rejectedRowsHelp:
    "O Knockdown nunca adivinha uma linha que não consegue ler. Corrija a linha no arquivo e importe de novo, ou adicione o lote à mão.",
  remove: "Remover",
  removeFilter: "Remover o filtro",
  resaleChecklist: "Para revender: documentos que o comprador vai pedir",
  resetFilters: "Limpar filtros",
  result: "Resultado",
  resumeMoves: "Retomar os movimentos automáticos",
  returnCeiling: "Teto pelo retorno",
  returnOnBid: "Retorno sobre o lance",
  returnOnTotalCost: "Retorno sobre o custo total",
  reviewed: "Revisado",
  reviewedByLawyer: "Revisado por advogado",
  reviewedOn: "Data da revisão",
  role: "Papel",
  roleUnknown: "Sem papel na API",
  ruler: "Régua do negócio",
  rulerHelp: "Arraste o martelo ou use as setas do teclado para testar um lance.",
  runSimulation: "Simular",
  saleDrop: "O preço de venda pode cair",
  saleObject: "O que vai a leilão",
  salePrice: "Preço de venda",
  saleTerms: "Condições de venda",
  saleTermsHistory: "Todas as versões das condições de venda",
  saleType: "Modalidade de venda",
  saleTypes: "Modalidades de venda",
  save: "Salvar",
  saveGroupTarget: "Salvar alvo do grupo",
  saveTarget: "Salvar alvo",
  savedSearch: "Busca salva",
  scenario: "Cenário",
  scenarioCase: "Cenário",
  scenarioCases: "Cenários",
  scope: "Escopo e conclusão",
  seeGroupFirst: "ver o grupo primeiro",
  seeWhatChanged: "ver o que mudou",
  sendInvite: "Enviar",
  sensitivity: "Sensibilidade",
  share: "Participação",
  shareMode: "Cotas",
  sharesMissing: "Faltam:",
  sharesOver: "Sobram:",
  shortfall: "Falta",
  showcaseNote:
    "Tela de teste com o visual novo. Os filtros, a ordem e os votos são os mesmos da lista.",
  signInHelp:
    "Entre com a sua conta do Google para usar o Knockdown. Se esta página continuar aparecendo, o login deste endereço ainda não foi configurado.",
  signInTitle: "Entrar",
  signOut: "Sair",
  simulate: "Testar este lance",
  simulateGroup: "Simular outro grupo",
  simulationNote: "Nada aqui altera o negócio salvo.",
  simulationResult: "Grupo simulado",
  skipLink: "Pular para o conteúdo",
  sortLots: "Ordenar por",
  source: "Fonte",
  sourceLink: "Link da fonte",
  sourcePending: "Fonte pendente",
  stageDate: "Data da praça",
  stagePrice: "Lance mínimo",
  stageTime: "Horário da praça",
  stagesPending: "Nenhuma praça registrada",
  state: "Estado",
  states: "Estados, separados por vírgula",
  suggestedPerson: "Pessoa sugerida",
  suggestedSale: "Venda sugerida",
  tableBase: "Veredito · base do cálculo",
  tableLot: "Lote / imóvel",
  tableRuler: "Régua",
  tableStage: "Praça",
  tableView: "Tabela",
  targetProfit: "Lucro desejado",
  targetReturn: "Retorno mínimo sobre o custo total (%)",
  targetShort: "meta",
  taskAffects: "Afeta",
  taskNeeds: "Precisa de",
  taskReason: "Por quê",
  tasks: "Pendências abertas",
  theme: "Tema",
  timing: "Quando é pago",
  total: "Total",
  totalCost: "Custo total",
  triage: "Triagem",
  triageAnalyze: "Analisar",
  triageDiscard: "Descartar",
  tryAgain: "Tentar de novo",
  tryShowcase: "Testar o visual novo",
  typedShare: "Cota digitada (%)",
  undo: "Desfazer",
  unknownAnswer: "Não sei",
  unknownKeptChip: "Inclui dados não informados",
  useComparablePrice: "Usar como preço de venda",
  value: "Valor",
  valuePending: "—",
  verdict: "Veredito",
  verdictAtBid: "no lance de",
  verdictLossReason: "Pelas premissas, dá prejuízo já no lance mínimo.",
  verdictMaximumBid: "Lance máximo para a meta",
  verdictMissing: "Para o veredito, falta",
  verdictNeedsPrice: "Falta o preço do lote.",
  verdictNeedsTarget: "Falta a meta de retorno nas premissas do grupo.",
  verdictNote:
    "Conta feita com as premissas do grupo, no menor lance mínimo ainda por vir. É um cálculo sobre hipóteses, não uma recomendação.",
  verdictReturn: "Retorno de",
  verdictRiskReason:
    "A conta fecha, mas a matrícula ou o edital trazem um risco que pede advogado. Veja os alertas.",
  verdictStages: "Próximas praças",
  verdictTarget: "Meta do grupo",
  vote: "Votação",
  voteAgainst: "Contra",
  voteFor: "A favor",
  waitingFor: "Esperando",
  waitingForReview: "Esperando revisão",
  weeklyTriage: "Lotes triados por semana, pela segunda-feira que abre a semana",
} as const;

export const problemTexts: Readonly<Record<string, string>> = {
  "acceptance-without-source": "Diga de onde vem a resposta sobre financiamento ou FGTS.",
  amount: "Um valor está negativo ou não é um número válido.",
  "appraisal-date": "Digite uma data válida para o laudo.",
  "attachment-count": "Digite a quantidade de penhoras como um número inteiro.",
  bid: "Digite o valor do lance e escolha a situação.",
  "bid-confirmation":
    "Confirme o lance dado antes de registrá-lo. Confira o teto e o lucro com esse valor.",
  "bid-deposit": "A caução precisa ser um valor de zero ou mais.",
  "bid-owner": "Só quem registrou este lance pode desfazê-lo.",
  "bid-stage": "Escolha uma praça válida.",
  checklist: "Escolha um item do checklist e a situação dele.",
  "checklist-item": "Esse item do checklist não vale para a modalidade de venda deste lote.",
  "city-price":
    "Cada cidade precisa de nome, UF com duas letras e um valor de zero ou mais por m².",
  "class-without-value": "Digite o valor ou marque que ele está faltando.",
  column: "Escolha a coluna para onde o card vai.",
  comparable: "Escolha onde fica o imóvel do anúncio.",
  "comparable-area":
    "Digite a área do anúncio em m², maior que zero. Para sugerir o preço, o lote também precisa de área.",
  "comparable-date": "Digite a data em que o anúncio foi consultado.",
  "comparable-link": "Cole o link do anúncio, começando com http.",
  "comparable-price": "Digite o preço pedido no anúncio, maior que zero.",
  "confirmation-without-source": "Um valor confirmado precisa da fonte.",
  "contract-balance": "O saldo do contrato não pode ser negativo.",
  contributions: "Digite pelo menos um aporte, cada um de zero ou mais.",
  "cross-origin": "Pedidos de outro site não podem alterar dados.",
  debt: "Escolha o tipo da dívida, a situação e quem paga.",
  "debt-amounts":
    "Digite o principal, a multa e os juros. Nenhum pode ser negativo, e o total precisa ser maior que zero.",
  "debt-source": "Diga onde a dívida foi encontrada.",
  "debt-year": "Digite um ano válido para a dívida.",
  duplicate: "Este lote já está no grupo.",
  email: "Digite um e-mail válido.",
  failed:
    "O Knockdown encontrou um erro e parou. Tente de novo e, se falhar outra vez, os logs do Worker no painel da Cloudflare mostram a causa.",
  field: "Escolha o dado a registrar e como ele é conhecido.",
  file: "Escolha o arquivo da lista da CAIXA para importar.",
  "itemized-kind": "A linha a detalhar não pode ser marcada como parte dela mesma.",
  label: "Digite um nome para a linha de custo.",
  "list-part":
    "O navegador enviou uma parte da lista que o Knockdown não entendeu. Recarregue a página e envie o arquivo de novo.",
  "list-report":
    "O navegador enviou o resumo da importação num formato que o Knockdown não entendeu. Recarregue a página e envie o arquivo de novo.",
  member: "Escolha um membro deste negócio e digite um aporte válido.",
  missing: "Esta página não existe ou é de outro grupo.",
  "months-to-sale": "Digite os meses até a venda como um número inteiro de zero ou mais.",
  name: "Digite um nome.",
  person: "Essa pessoa não é membro deste grupo.",
  profession: "Escolha a profissão de quem revisou.",
  "professional-name": "Digite o nome do profissional.",
  "reason-required": "Diga por que o card volta ou sai do quadro.",
  "record-reading": "Confira o que vai a leilão e a quantidade de penhoras.",
  "reference-date": "Digite a data a que os valores da dívida se referem.",
  "registration-number": "Digite o número de registro do profissional.",
  "request-body":
    "O navegador enviou dados que o Knockdown não entendeu. Recarregue a página e tente de novo.",
  "review-date": "Digite a data da revisão.",
  rule: "Escolha uma regra de decisão para este assunto.",
  "sale-price-source": "Um preço de venda confirmado precisa da fonte.",
  "sale-terms": "Responda as perguntas sobre financiamento, FGTS e ocupação.",
  "same-column": "O card já está nessa coluna.",
  scope: "Descreva o que o profissional revisou.",
  "share-mode": "Escolha como dividir as cotas.",
  "signed-out": "A sua sessão terminou. Entre de novo para continuar.",
  source: "Um custo confirmado precisa da fonte.",
  "stage-date": "Digite uma data válida para cada praça.",
  "stage-order": "Coloque as praças em ordem de data.",
  "stage-price": "O lance mínimo de uma praça não pode ser negativo.",
  "stage-time": "Digite um horário válido para cada praça.",
  state: "Digite o estado com duas letras, como SE.",
  status: "Escolha uma situação que combine com este lance.",
  subjects: "Escolha só assuntos que esta profissão cobre neste lote.",
  "target-profit": "Digite o lucro desejado como um valor.",
  undo: "Este card não tem movimento automático para desfazer.",
  "value-kind": "Esse tipo de valor não serve para este dado.",
  "value-out-of-range": "Esse valor está fora do intervalo que este dado aceita.",
  "value-without-class": "Escolha como o valor é conhecido.",
  vote: "Escolha o que está votando e o seu voto.",
};

export function bidStatusLabel(status: BidStatus): string {
  switch (status) {
    case BidStatus.LOST: {
      return "Perdido";
    }
    case BidStatus.OUTBID: {
      return "Superado";
    }
    case BidStatus.PLACED: {
      return "Dado";
    }
    case BidStatus.PLANNED: {
      return "Planejado";
    }
    case BidStatus.WITHDRAWN: {
      return "Retirado";
    }
    case BidStatus.WON: {
      return "Arrematado";
    }
  }
}

export function boardColumnLabel(column: BoardColumn): string {
  switch (column) {
    case BoardColumn.BID_PLACED: {
      return "Lance dado";
    }
    case BoardColumn.DILIGENCE: {
      return "Diligência";
    }
    case BoardColumn.DISCARDED: {
      return "Descartado";
    }
    case BoardColumn.DISCOVERED: {
      return "Descoberto";
    }
    case BoardColumn.IN_ANALYSIS: {
      return "Em análise";
    }
    case BoardColumn.READY_TO_BID: {
      return "Pronto para lance";
    }
    case BoardColumn.WON: {
      return "Arrematado";
    }
  }
}

export function costKindLabel(kind: CostLineKind): string {
  switch (kind) {
    case CostLineKind.AGGREGATE: {
      return "Agregado a detalhar";
    }
    case CostLineKind.FIXED: {
      return "Fixo";
    }
    case CostLineKind.INCOME_TAX: {
      return "Alíquota de IR sobre o ganho";
    }
    case CostLineKind.MONTHLY: {
      return "Mensal";
    }
    case CostLineKind.PERCENTAGE_OF_BID: {
      return "Percentual do lance";
    }
    case CostLineKind.PERCENTAGE_OF_SALE: {
      return "Percentual do preço de venda";
    }
  }
}

export function decisionRuleLabel(rule: DecisionRule): string {
  switch (rule) {
    case DecisionRule.EVERYONE: {
      return "Todos";
    }
    case DecisionRule.MAJORITY_OF_PEOPLE: {
      return "Maioria das pessoas";
    }
    case DecisionRule.MAJORITY_OF_SHARES: {
      return "Maioria das cotas";
    }
  }
}

export function decisionSubjectLabel(subject: DecisionSubject): string {
  switch (subject) {
    case DecisionSubject.ACCEPT_OFFER: {
      return "Aceitar uma proposta de compra";
    }
    case DecisionSubject.ENTER_AUCTION: {
      return "Dar lance neste leilão";
    }
    case DecisionSubject.RENOVATION_OVER_BUDGET: {
      return "Gastar acima do orçamento da reforma";
    }
    case DecisionSubject.SET_CEILING: {
      return "Definir o teto";
    }
    case DecisionSubject.TRIAGE: {
      return "Triagem";
    }
  }
}

export function groupsLead(count: number): string {
  const word = count === 1 ? "grupo" : "grupos";
  return `Você está em ${count} ${word}. ${copy.myGroupsHelp}`;
}

export function onboardingTitle(groupName: string | null): string {
  return groupName == null ? "Você entrou no grupo" : `Você entrou no grupo ${groupName}`;
}

export function confirmedCount(confirmed: number, total: number): string {
  return `${confirmed} de ${total} confirmados`;
}

export function daysLeft(dayCount: number): string {
  return dayCount === 0 ? "hoje" : `faltam ${dayCount} dias`;
}

export function lotsShowing(shown: number, total: number): string {
  return `Mostrando ${shown} de ${total} lotes`;
}

export function lotsSubtitle(
  totalCount: number,
  worthwhileCount: number,
  belowTargetCount: number,
  auctionsCount: number,
): string {
  return `${totalCount} lotes · ${worthwhileCount} valem · ${belowTargetCount} abaixo do alvo · ${auctionsCount} leilões nos próximos 7 dias`;
}

export function returnPhrase(returnText: string, costText: string, targetText: string): string {
  return `retorno ${returnText} sobre o custo de ${costText} · alvo ${targetText}`;
}

export function stagePhrase(stageNumber: number, when: string, days: string): string {
  return `${stageNumber}ª praça · ${when} · ${days}`;
}

export function todaySummary(
  worthwhileCount: number,
  laterCount: number,
  belowTargetCount: number,
  isWide: boolean,
): string {
  const now = isWide
    ? `${worthwhileCount} lotes valem a pena agora`
    : `${worthwhileCount} valem a pena agora`;
  const later = `${laterCount} valem só na próxima praça`;
  return isWide ? `${now} · ${later} · ${belowTargetCount} abaixo do alvo` : `${now} · ${later}`;
}

export function pageTitle(title: string): string {
  return `${title} · ${copy.productName}`;
}

export function recordFlagLabel(flag: RecordFlag): string {
  switch (flag) {
    case RecordFlag.ADVERSE_POSSESSION: {
      return "Usucapião";
    }
    case RecordFlag.FIDUCIARY_LIEN: {
      return "Alienação fiduciária";
    }
    case RecordFlag.FOREIRO: {
      return "Imóvel foreiro (aforamento ou terreno de marinha)";
    }
    case RecordFlag.INALIENABILITY: {
      return "Inalienabilidade";
    }
    case RecordFlag.LEASE: {
      return "Locação averbada";
    }
    case RecordFlag.MORTGAGE: {
      return "Hipoteca";
    }
    case RecordFlag.SEPARATE_PARKING: {
      return "Vaga com matrícula própria";
    }
    case RecordFlag.SETTLEMENT_IN_KIND: {
      return "Dação em pagamento";
    }
    case RecordFlag.UNAVAILABILITY: {
      return "Indisponibilidade";
    }
    case RecordFlag.USUFRUCT: {
      return "Usufruto";
    }
  }
}

export function propertyKindLabel(kind: PropertyKind): string {
  switch (kind) {
    case PropertyKind.APARTMENT: {
      return "Apartamento";
    }
    case PropertyKind.COMMERCIAL: {
      return "Comercial";
    }
    case PropertyKind.HOUSE: {
      return "Casa";
    }
    case PropertyKind.LAND: {
      return "Terreno";
    }
    case PropertyKind.OTHER: {
      return "Outro";
    }
  }
}

export function saleTypeLabel(saleType: SaleType): string {
  switch (saleType) {
    case SaleType.DIRECT_SALE: {
      return "Venda direta";
    }
    case SaleType.EXTRAJUDICIAL: {
      return "Leilão extrajudicial";
    }
    case SaleType.ISOLATED_PRODUCTIVE_UNIT: {
      return "Unidade produtiva isolada";
    }
    case SaleType.JUDICIAL: {
      return "Leilão judicial";
    }
    case SaleType.OPEN_BIDDING: {
      return "Licitação aberta";
    }
  }
}

export function bidsSubtitle(count: number, above: number): string {
  return `${count} registros · ${above} planejado acima do teto aprovado`;
}

export function bidsWarning(code: string, amount: string): string {
  return `O lance planejado do ${code} (${amount}) está acima do teto aprovado pelo grupo. Nada foi enviado: o registro é um planejamento.`;
}

export function paymentLabel(method: PaymentMethod): string {
  switch (method) {
    case PaymentMethod.CASH: {
      return copy.bidsCash;
    }
    case PaymentMethod.FINANCING: {
      return copy.bidsFinancing;
    }
    case PaymentMethod.INSTALLMENTS: {
      return copy.bidsInstallments;
    }
  }
}

export function lotCode(identifier: string): string {
  return identifier.length > 0 ? `${copy.lot} ${identifier}` : copy.lot;
}

export function lotVerdictPhrase(cost: string, returned: string, target: string): string {
  return `no custo total de ${cost} o retorno é ${returned}, o alvo do grupo é ${target}.`;
}

export function dossierVerdictPhrase(
  cost: string,
  returned: string,
  target: string,
  isAbove: boolean,
): string {
  const relation = isAbove ? "acima" : "abaixo";
  return `No custo total de ${cost} o retorno sobre o custo é ${returned}, ${relation} do alvo de ${target} que o grupo salvou.`;
}

export function occupancyLabel(occupancy: Occupancy): string {
  switch (occupancy) {
    case Occupancy.OCCUPIED: {
      return "ocupado";
    }
    case Occupancy.UNKNOWN: {
      return "ocupação não informada";
    }
    case Occupancy.VACANT: {
      return "desocupado";
    }
  }
}

export function acceptanceLabel(acceptance: Acceptance): string {
  switch (acceptance) {
    case Acceptance.ACCEPTED: {
      return "aceito";
    }
    case Acceptance.PENDING: {
      return "não confirmado";
    }
    case Acceptance.REFUSED: {
      return "não aceito";
    }
  }
}

export function taskLine(task: Task): string {
  const tone = task.isCritical ? "crítica" : "aberta";
  const detail = task.subject.length > 0 ? task.subject : taskKindLabel(task.kind);
  return `${tone} · ${detail}`;
}

function taskKindLabel(kind: TaskKind): string {
  switch (kind) {
    case TaskKind.ADD_NOTICE_LINK: {
      return "adicionar o link do edital";
    }
    case TaskKind.ADD_PROPERTY_RECORD_LINK: {
      return "adicionar o link da matrícula, bloqueia “pronto para lance”";
    }
    case TaskKind.ADD_SOURCE_LINK: {
      return "adicionar o link da origem";
    }
    case TaskKind.CHECK_PROPERTY_TAX: {
      return "IPTU do exercício ausente, o resultado não é calculado";
    }
    case TaskKind.CHOOSE_PURCHASE_STRUCTURE: {
      return "quem paga os débitos e a estrutura de compra (a definir)";
    }
    case TaskKind.FILL_COST_LINE: {
      return "completar uma linha de custo";
    }
    case TaskKind.FILL_MONTHS_TO_SALE: {
      return "informar os meses até a venda";
    }
    case TaskKind.FILL_SALE_PRICE: {
      return "informar o preço de venda";
    }
    case TaskKind.FIX_PURCHASE_GROUP: {
      return "acertar o grupo da compra";
    }
    case TaskKind.RECHECK_SALE_TERMS: {
      return "conferir de novo os termos do edital";
    }
    case TaskKind.RECORD_AUCTION_DATES: {
      return "registrar as datas do leilão";
    }
    case TaskKind.REQUEST_REVIEW: {
      return "pedir revisão profissional";
    }
    case TaskKind.RESOLVE_CONCERN: {
      return "resolver um ponto em aberto";
    }
    case TaskKind.RESOLVE_SOURCE_CONFLICT: {
      return "resolver fontes que não batem";
    }
  }
}

export function scenarioCaseLabel(scenarioCase: ScenarioCase): string {
  switch (scenarioCase) {
    case ScenarioCase.LIKELY: {
      return "Provável";
    }
    case ScenarioCase.OPTIMISTIC: {
      return "Otimista";
    }
    case ScenarioCase.PESSIMISTIC: {
      return "Pessimista";
    }
  }
}

export function verdictLabel(verdict: Verdict): string {
  switch (verdict) {
    case Verdict.AT_RISK: {
      return "Risco a pesar";
    }
    case Verdict.BELOW_TARGET: {
      return "Abaixo do alvo";
    }
    case Verdict.INCOMPLETE: {
      return "Faltam dados";
    }
    case Verdict.LOSS: {
      return "Prejuízo";
    }
    case Verdict.WORTHWHILE: {
      return "Vale a pena";
    }
  }
}

export function paymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case PaymentMethod.CASH: {
      return "À vista";
    }
    case PaymentMethod.FINANCING: {
      return "Financiamento";
    }
    case PaymentMethod.INSTALLMENTS: {
      return "Parcelado";
    }
  }
}

export function stageLabel(stageNumber: number): string {
  return `Praça ${String(stageNumber)}`;
}

export function debtKindLabel(kind: DebtKind): string {
  switch (kind) {
    case DebtKind.CONDOMINIUM: {
      return "Condomínio";
    }
    case DebtKind.CONSTRUCTION_SOCIAL_SECURITY: {
      return "INSS de obra";
    }
    case DebtKind.FIRE_SAFETY_FEE: {
      return "Taxa de bombeiros";
    }
    case DebtKind.LAUDEMIUM: {
      return "Foro e laudêmio";
    }
    case DebtKind.MUNICIPAL_PROPERTY_TAX: {
      return "IPTU";
    }
    case DebtKind.OTHER: {
      return "Outra dívida";
    }
  }
}

export function debtPayerLabel(payer: DebtPayer): string {
  switch (payer) {
    case DebtPayer.BUYER: {
      return "O comprador";
    }
    case DebtPayer.SALE_PROCEEDS: {
      return "O preço da venda";
    }
    case DebtPayer.SELLER: {
      return "O vendedor";
    }
  }
}

export function debtPeriodLabel(period: DebtPeriod): string {
  switch (period) {
    case DebtPeriod.ACQUISITION_YEAR: {
      return "Do ano da aquisição";
    }
    case DebtPeriod.AFTER_ACQUISITION: {
      return "Dos anos depois da aquisição";
    }
    case DebtPeriod.BEFORE_ACQUISITION: {
      return "Dos anos antes da aquisição";
    }
    case DebtPeriod.WITHOUT_YEAR: {
      return "Sem ano";
    }
  }
}

export function debtStatusLabel(status: DebtStatus): string {
  switch (status) {
    case DebtStatus.ACTIVE_DEBT: {
      return "Em dívida ativa";
    }
    case DebtStatus.INSTALLMENTS: {
      return "Parcelada";
    }
    case DebtStatus.OPEN: {
      return "Em aberto";
    }
  }
}

export function riskLevelLabel(level: RiskLevel): string {
  switch (level) {
    case RiskLevel.HIGH: {
      return "Alto";
    }
    case RiskLevel.LOW: {
      return "Baixo";
    }
    case RiskLevel.MEDIUM: {
      return "Médio";
    }
  }
}

export function riskLevelReason(level: RiskLevel): string {
  switch (level) {
    case RiskLevel.HIGH: {
      return "Há um alerta que pode anular a compra ou tirar a posse; só siga com o advogado.";
    }
    case RiskLevel.LOW: {
      return "Nada do que foi registrado pede cuidado especial; confira os originais antes do lance.";
    }
    case RiskLevel.MEDIUM: {
      return "Há pontos de atenção que mudam custo ou prazo; confira cada alerta antes do lance.";
    }
  }
}

export function debtLikelihoodLabel(likelihood: DebtLikelihood): string {
  switch (likelihood) {
    case DebtLikelihood.HIGH: {
      return "alta";
    }
    case DebtLikelihood.LOW: {
      return "baixa";
    }
    case DebtLikelihood.MEDIUM: {
      return "média";
    }
  }
}

export function likelihoodReasonText(reason: LikelihoodReason): string {
  switch (reason) {
    case LikelihoodReason.FOLLOWS_PROPERTY: {
      return "a dívida acompanha o imóvel, e o credor pode cobrar do novo dono se o antigo não pagar";
    }
    case LikelihoodReason.NOTICE_NAMES_BUYER: {
      return "o edital põe a dívida no comprador";
    }
    case LikelihoodReason.PAID_FROM_PRICE: {
      return "a dívida sai do valor do lance";
    }
    case LikelihoodReason.SELLER_PAYS: {
      return "o edital põe a dívida no vendedor";
    }
    case LikelihoodReason.TAX_IN_PRICE: {
      return "no leilão judicial o IPTU anterior sai do valor do lance (art. 130 do CTN)";
    }
    case LikelihoodReason.TRANSFER_NEEDS_IT: {
      return "o cartório pode exigir o laudêmio quitado para registrar";
    }
  }
}

export function saleObjectLabel(saleObject: SaleObject): string {
  switch (saleObject) {
    case SaleObject.BARE_OWNERSHIP: {
      return "Nua-propriedade";
    }
    case SaleObject.FULL_OWNERSHIP: {
      return "Propriedade plena";
    }
    case SaleObject.IDEAL_FRACTION: {
      return "Parte ideal";
    }
    case SaleObject.RIGHTS: {
      return "Direitos do devedor ou do comprador";
    }
  }
}

export function noticeKindLabel(kind: NoticeKind): string {
  switch (kind) {
    case NoticeKind.CREDITORS_RANKING: {
      return "Cita CTN 130 e CPC 908, sem dizer quem paga o que o lance não cobrir";
    }
    case NoticeKind.FREE_OF_LIENS: {
      return "Livre de ônus: o que o lance não cobrir é do devedor";
    }
    case NoticeKind.OTHER_DEBTS_TO_BUYER: {
      return "Só CTN 130, e outros débitos ficam com o arrematante";
    }
    case NoticeKind.PAID_FROM_PRICE: {
      return "IPTU e condomínio saem do lance, e a diferença fica com o arrematante";
    }
  }
}

export function recordAlertText(alert: RecordAlert): string {
  switch (alert) {
    case RecordAlert.ADVERSE_POSSESSION: {
      return "Usucapião na matrícula: o curso desaconselha participar.";
    }
    case RecordAlert.ATTACHMENTS: {
      return "Penhoras na matrícula: monte a ordem de pagamento (trabalhista, tributos, garantia real e as demais por data). A baixa vem depois da arrematação.";
    }
    case RecordAlert.BARE_OWNERSHIP: {
      return "Nua-propriedade: sem uso nem aluguel enquanto durar o usufruto, que pode ser vitalício.";
    }
    case RecordAlert.CREDITORS_RANKING: {
      return "O edital não diz quem paga a dívida que o lance não cobrir: monte o concurso de credores.";
    }
    case RecordAlert.DATES_UNNOTIFIED: {
      return "O devedor não foi avisado das datas do leilão (art. 27, § 2º-A, da Lei 9.514). Se isso anula o leilão é tema para o advogado.";
    }
    case RecordAlert.DEBTOR_NOTICES_UNKNOWN: {
      return "Leilão extrajudicial: confira se a intimação para purgar a mora foi registrada e se o devedor foi avisado das datas do leilão.";
    }
    case RecordAlert.DEBTOR_UNNOTIFIED: {
      return "O devedor não foi intimado para purgar a mora: a falta dessa intimação pode anular a consolidação e o leilão (art. 26 e art. 30 da Lei 9.514).";
    }
    case RecordAlert.FOREIRO: {
      return "Imóvel foreiro: a transferência paga laudêmio e o imóvel paga foro todo ano. Confira os valores com a SPU ou com o senhorio antes do lance.";
    }
    case RecordAlert.FIDUCIARY_LIEN: {
      return "Alienação fiduciária: no leilão judicial vai só o direito do devedor, e o saldo pode ficar com você.";
    }
    case RecordAlert.IDEAL_FRACTION: {
      return "Parte ideal: você vira dono junto com outras pessoas e não decide sozinho sobre o imóvel.";
    }
    case RecordAlert.INALIENABILITY: {
      return "Inalienabilidade: não impede o leilão, e o juiz a cancela depois da arrematação.";
    }
    case RecordAlert.LEASE: {
      return "Locação na matrícula: um contrato com vigência e averbado pode valer contra você.";
    }
    case RecordAlert.LOW_PRICE: {
      return "Lance abaixo de 50% da avaliação: risco de preço vil no leilão judicial. Na Justiça do Trabalho a regra pode ser outra.";
    }
    case RecordAlert.MORTGAGE_UNNOTIFIED: {
      return "Hipoteca sem a intimação do credor confirmada: não a trate como cancelada sem ler o processo com advogado.";
    }
    case RecordAlert.OTHER_DEBTS_TO_BUYER: {
      return "Outros débitos ficam com o arrematante: o condomínio pode passar a você.";
    }
    case RecordAlert.PAID_FROM_PRICE: {
      return "IPTU e condomínio saem do lance e a diferença é sua: some as dívidas e compare com o lance.";
    }
    case RecordAlert.RIGHTS: {
      return "Leilão de direitos: o saldo do contrato pode ficar com você, e ITBI e registro podem sair em dobro.";
    }
    case RecordAlert.SEPARATE_PARKING: {
      return "Vaga com matrícula própria: confira se a vaga vai junto no leilão.";
    }
    case RecordAlert.SETTLEMENT_IN_KIND: {
      return "Dação em pagamento: o dono atual recebeu o imóvel por uma dívida. Confira as dívidas dele.";
    }
    case RecordAlert.STALE_APPRAISAL: {
      return "Laudo com mais de um ano: atualize a avaliação pelo índice do tribunal antes de calcular o lance.";
    }
    case RecordAlert.UNAVAILABILITY: {
      return "Indisponibilidade: não impede o leilão. Peça o cancelamento em cada processo depois da arrematação.";
    }
    case RecordAlert.USUFRUCT: {
      return "Usufruto: quem tem o direito precisa ser intimado da data do leilão.";
    }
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

export type AttachmentPatterns = {
  canceled: RegExp;
  mentioned: RegExp;
};

export type RecordFlagPattern = {
  flag: RecordFlag;
  pattern: RegExp;
};
