import type { ReviewSubject } from '#source/domain/review';
import type { MissingInput } from '#source/domain/scenario';
import type { CaseSettings } from '#source/domain/scenario-cases';
import type { Task } from '#source/domain/tasks';
import { enumValue } from '#source/client/enums';
import { RowProblem } from '#source/contract/list-import';
import { LotOrder } from '#source/contract/list-query';
import { ActivityKind, DealChange, LinkKind, SettingsPart } from '#source/contract/shared';
import { AfterAuctionStep, ResaleDocument } from '#source/domain/after-auction';
import { BidStatus, PaymentMethod } from '#source/domain/bid';
import { ComparableReach } from '#source/domain/comparable';
import { CostGroup, CostLineKind, CostTiming } from '#source/domain/cost-line';
import {
  DebtKind,
  DebtLikelihood,
  DebtPayer,
  DebtPeriod,
  DebtStatus,
  LikelihoodReason,
} from '#source/domain/debt';
import { DecisionOutcome, DecisionRule, DecisionSubject } from '#source/domain/decision';
import { ChecklistItem, ChecklistStatus, SaleType } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import {
  BindingLimit,
  GroupProblem,
  MemberRole,
  PurchaseStructure,
  ShareMode,
} from '#source/domain/group';
import { ListingField } from '#source/domain/listing-reading';
import { LotField, LotSource, PropertyKind } from '#source/domain/lot';
import { PipelineColumn, MoveReason } from '#source/domain/pipeline';
import {
  NoticeKind,
  RecordAlert,
  RecordFlag,
  RiskLevel,
  SaleObject,
} from '#source/domain/record-reading';
import { DealAssumption, isDealAssumption, Profession } from '#source/domain/review';
import { Acceptance, Occupancy, SaleTermsPart } from '#source/domain/sale-terms';
import { ScenarioInput } from '#source/domain/scenario';
import { ScenarioCase } from '#source/domain/scenario-cases';
import { TaskEffect, TaskKind } from '#source/domain/tasks';
import { Verdict } from '#source/domain/verdict';

const CHOICE_SUMMARY_LENGTH = 26;
const BASIS_POINTS_PER_PERCENT = 100;
const MAXIMUM_SHOWN_UNREAD_COUNT = 9;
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
export const copy = {
  acceptInvitation: 'Aceitar',
  accessIdentity: 'identidade do Cloudflare Access',
  activeFilters: 'Filtros ativos',
  activityTitle: 'O que mudou',
  addCostLine: 'Adicionar linha',
  addDebt: 'Registrar dívida',
  addOpportunity: 'Registrar lote',
  addOpportunityHelp:
    'Use quando o lote não vem da lista da CAIXA. Um lote sem link da fonte fica com a tarefa de adicionar o link até alguém informar a fonte.',
  addReview: 'Registrar uma revisão profissional',
  address: 'Endereço',
  addressNumber: 'Número',
  addressNumberHint: 'Apenas números. Se não houver número, deixe em branco.',
  adminLinkTitle: 'Este link é de uma ação de admin',
  adminRole: 'Admin',
  adminRule: 'só o admin edita o grupo, convida e remove membros',
  adoptComparablePrice: 'Usar como hipótese',
  afterAuction: 'Depois do arremate',
  afterAuctionNote:
    'Os prazos são os que o curso ensina. Confira cada um no edital e com o advogado. Os dias úteis não descontam feriados.',
  aggregateItemized: 'Detalhado',
  aggregateLeft: 'Falta detalhar',
  aggregateTotal: 'A detalhar',
  allGroups: 'Todos os grupos',
  amount: 'Valor',
  annualizedReturn: 'Retorno ao ano',
  answerAgainst: 'Não',
  answerFor: 'Sim',
  anyChoice: 'Todos',
  anyColumn: 'Qualquer coluna',
  anyCount: 'Qualquer',
  anyKind: 'Qualquer tipo',
  applyBidToScenario: 'Usar este lance no cenário',
  applyFilters: 'Filtrar',
  appraisal: 'Avaliação',
  appraisalDate: 'Data do laudo de avaliação (leilão judicial)',
  appraisalShare: 'Preço de venda estimado (% da avaliação)',
  archive: 'Arquivar',
  archivedLots: 'Lotes arquivados',
  archivedLotsNote:
    'Saíram da lista e do quadro, mas nada foi apagado. Desarquivar devolve ao lugar de antes.',
  archivedShort: 'Arquivados',
  areaHint: 'Apenas números, com vírgula ou ponto. Ex.: 44,25',
  assumedBrokerage: 'Corretagem (% da venda)',
  assumedCommission: 'Comissão do leiloeiro (% do lance)',
  assumedCondominiumFee: 'Condomínio por mês (R$)',
  assumedDeed: 'Escritura e registro (R$)',
  assumedDocuments: 'Certidões e documentos (R$)',
  assumedEviction: 'Desocupação, acordo ou advogado, se o imóvel não estiver desocupado (R$)',
  assumedEvictionFees: 'Custas e notificações da desocupação, se não estiver desocupado (R$)',
  assumedIncomeTax: 'Imposto de renda sobre o ganho (%)',
  assumedLegalAdvisory: 'Assessoria jurídica (% do lance)',
  assumedPropertyTax: 'IPTU por mês (R$)',
  assumedRenovation: 'Reforma por lote, quando o lote não tem área (R$)',
  assumedRenovationPerSquareMeter: 'Reforma por m² (R$)',
  assumedTransferTax: 'ITBI (% do lance)',
  assumptions: 'Premissas do grupo',
  assumptionsCityPrices:
    'Preço de venda do m² por cidade ou por bairro. Deixe o bairro vazio para valer na cidade toda. O preço do bairro vale mais que o da cidade, e quando o lote tem área vale o menor entre este preço e a parte da avaliação.',
  assumptionsHelp:
    'O Knockdown usa estes valores em todo lote que ainda não tem o seu, como hipótese. O que alguém digitar no lote vale mais que a premissa. Um campo vazio usa o padrão do sistema mostrado nele: a comissão padrão é zero na venda direta da CAIXA e o condomínio padrão é zero fora de apartamentos. Os cards só andam sozinhos pelo veredito depois que o grupo salva a sua meta de retorno.',
  assumptionsSaved: 'Premissas salvas.',
  attachmentCount: 'Penhoras na matrícula',
  auctionDatesPending: 'Sem data de leilão',
  auctionStage: 'Praça',
  auctioneer: 'Leiloeiro',
  author: 'Registrado por',
  automaticAuthor: 'Knockdown',
  automaticEntry: 'Automático',
  automation: 'Automação',
  awaitingMyVote: 'Só os lotes esperando meu voto',
  awaitingMyVoteChip: 'Esperando meu voto',
  backToList: 'Voltar ao visual atual',
  bathroomsMinimum: 'Banheiros',
  bedroomsMinimum: 'Quartos',
  bidAboveCeiling: 'Este lance está acima do teto do grupo.',
  bidActions: 'Ações',
  bidAmount: 'Lance',
  bidLimit: 'Lance limite',
  bidStatus: 'Situação',
  bidUpdated: 'Lance atualizado.',
  bidUsedInScenario: 'Lance planejado do cenário atualizado.',
  bidder: 'Titular do lance',
  bidderPending: 'Ainda sem titular',
  bids: 'Meus lances',
  bidsAboveCeiling: 'Lances acima do teto do grupo',
  bidsHowNever:
    'O Knockdown não envia, não paga e não dá lance: quem registra no site do leiloeiro é o titular do lance.',
  bidsHowOutbid:
    '"Superado" é relatado por um sócio com hora e autor. Não há monitoramento do site do leiloeiro (A3).',
  bidsHowSnapshot:
    'Cada lance guarda o cenário e o teto aprovado do momento em que foi registrado, o histórico não muda depois.',
  bidsHowTitle: 'Como isto funciona',
  blankChoice: 'Não informado',
  breakEvenNote: 'Cálculos sobre hipóteses. São limites, não recomendações.',
  breakEvenTitle: 'Pontos de equilíbrio',
  buyerDebts: 'Dívidas que o comprador paga',
  calculationPending: 'Não calculado',
  cancel: 'Cancelar',
  cancelBid: 'Voltar sem registrar',
  cancelInvitation: 'Cancelar convite',
  cardsMoved: 'Cards movidos',
  caseReturn: 'Retorno',
  caseSale: 'Venda',
  caseYear: 'Ao ano',
  cashBeforeSale: 'Dinheiro antes da venda',
  ceiling: 'Teto do grupo',
  ceilingToday: 'Teto calculado hoje',
  changeRecordReading: 'Registrar o que a matrícula e o edital dizem',
  changeSaleTerms: 'Alterar condições de venda',
  changedParts: 'Mudou',
  changesChanged: 'alterados',
  changesDelisted: 'fora da lista',
  changesNew: 'novos',
  changesRejected: 'recusado',
  changesSaved: 'Alterações salvas.',
  checkTheForm: 'Confira o formulário',
  checkThisPart: 'Confira esta parte do formulário:',
  checkedAgain: 'Conferido de novo, nada mudou',
  checklist: 'Checklist de diligência',
  checklistAnswerSaved: 'Resposta salva.',
  chooseOption: 'Selecione',
  chooseStateFirst: 'Escolha o estado primeiro.',
  cities: 'Cidades, separadas por vírgula',
  city: 'Cidade',
  classify: 'Classificar',
  clearAll: 'Limpar tudo',
  clearFilters: 'Limpar',
  clearSearch: 'Limpar busca',
  clearSelection: 'Desmarcar',
  close: 'Fechar',
  closeFilters: 'Fechar filtros',
  columnBid: 'Maior lance',
  columnLot: 'Lote',
  columnMinimum: 'Lance mínimo',
  columnNotes: 'Obs.',
  columnRuler: 'Régua',
  columnRules: 'Regras por coluna',
  columnStage: 'Praça',
  columnVerdict: 'Veredito · base do cálculo',
  commissionRule: 'Regra da comissão',
  comparableAdded: 'Anúncio adicionado.',
  comparableArea: 'Área (m²)',
  comparableLink: 'Link do anúncio',
  comparableLinkHint: 'Cole o endereço do anúncio do imóvel parecido.',
  comparableObservedOn: 'Data da consulta',
  comparablePrice: 'Preço pedido (R$)',
  comparableReach: 'Onde fica',
  comparables: 'Comparáveis de mercado',
  comparablesEmpty:
    'Nenhum anúncio registrado. Procure na OLX e nos portais, primeiro no mesmo condomínio, depois na mesma rua e no mesmo bairro, com tipo e área parecidos.',
  comparablesNeedArea: 'Informe a área do lote para sugerir um preço de venda.',
  comparablesNew: 'Adicionar anúncio',
  comparablesWeak:
    'Com menos de 3 anúncios a mediana é fraca. Registre mais antes de confiar nela.',
  complement: 'Complemento',
  confirm: 'Confirmar',
  confirmBid: 'Registrar lance feito',
  confirmedInputs: 'Dados confirmados do cenário nos lotes em que o grupo decidiu dar lance',
  continueStep: 'Continuar',
  contractBalance: 'Saldo do contrato, se for leilão de direitos (R$)',
  costGroup: 'Grupo de custo',
  costLineSaved: 'Custo salvo.',
  costRise: 'Custos podem subir',
  costSheet: 'Planilha de custos',
  countHint: 'Só número inteiro.',
  coveredAssumptions: 'Hipóteses cobertas',
  createGroup: 'Criar grupo',
  createGroupHelp: 'Depois de salvar, configure as premissas e convide os sócios.',
  createGroupShort: 'Criar grupo',
  criticalTasksOpen: 'Pendências críticas abertas',
  crossOriginRefused: 'Pedidos de outro site não podem alterar dados.',
  currentGroupTag: 'Atual',
  dealNote: 'Cada negócio tem seus próprios participantes, com teto, cota e papel.',
  dealTerms: 'Estrutura da compra e regra de saída',
  dealTermsSaved: 'Estrutura e regra de saída salvas.',
  dealTitle: 'Negócio: quem entrou',
  debtAdded: 'Dívida registrada.',
  debtKind: 'Tipo de dívida',
  debtLikelihood: 'Chance de ficar com o comprador',
  debtLink: 'Link',
  debtLinkHint: 'Cole o endereço da consulta, como a página da prefeitura ou do condomínio.',
  debtList: 'Dívidas',
  debtPayer: 'Quem paga',
  debtPayerHint: 'Uma hipótese até um advogado revisar.',
  debtStatus: 'Situação',
  debtYear: 'Ano do exercício',
  debtYearHint: 'O exercício da dívida, como o ano do IPTU.',
  debtorNotified: 'Extrajudicial: o devedor foi intimado para purgar a mora?',
  debtorToldOfDates: 'Extrajudicial: o devedor foi avisado das datas do leilão?',
  decisionRules: 'Regras de decisão',
  declaredDebts: 'Dívidas que o edital declara',
  declineInvitation: 'Recusar',
  defaultsNotice:
    'Os vereditos usam os valores padrão do sistema, e os cards ainda não andam sozinhos por eles. Ajuste as premissas e salve a meta de retorno do grupo.',
  deposit: 'Caução',
  description: 'Descrição',
  digestAuctions: 'Praças nos próximos 7 dias',
  digestBelowTarget: 'abaixo da meta',
  digestTitle: 'Resumo de hoje',
  digestWorthwhile: 'valem a pena',
  digestsEmailed: 'Resumos enviados por e-mail',
  discard: 'Descartar',
  discardText:
    'Tem certeza que deseja descartar o que preencheu? O formulário fecha e os dados digitados se perdem.',
  discardTitle: 'Descartar alterações?',
  discardedAutomatically: 'Automático',
  discardedEmpty: 'Nenhum lote descartado',
  discardedEmptyText:
    'Os lotes descartados na triagem aparecem aqui. Daqui, você pode trazer qualquer um de volta.',
  discardedLots: 'Descartados',
  discount: 'Desconto',
  displayName: 'Nome',
  displayNameHint:
    'Aparece para os sócios nos votos, nos lances e na lista de membros. Até 40 caracteres.',
  displayNameSaved: 'Nome atualizado.',
  documentLinkHint: 'Cole o endereço do arquivo ou da página do documento.',
  documents: 'Documentos',
  dossier: 'Dossiê',
  downloadCosts: 'Baixar a planilha de custos',
  downloadFile: 'Baixar arquivo',
  dropHere: 'Soltar aqui',
  dueOn: 'até',
  edit: 'Editar',
  editAssumptions: 'Editar premissas',
  editBid: 'Editar lance',
  editCostLine: 'Editar ou remover esta linha',
  editDealTerms: 'Alterar estrutura e regra de saída',
  editGroup: 'Editar grupo',
  editGroupNote: 'Convites, sócios e premissas são gerenciados nas respectivas seções.',
  editLinks: 'Editar links',
  editLot: 'Editar lote',
  editLotNote:
    'Alterações ficam registradas com autor e data, e o veredito é recalculado. O que veio da importação aparece bloqueado.',
  editSavedSearch: 'Editar busca salva',
  editScenario: 'Ajustar cenário',
  elevatorChip: 'Com elevador',
  email: 'E-mail',
  emailPlaceholder: 'nome@exemplo.com',
  emptyActivity: 'Nada aconteceu sozinho ainda.',
  emptyArchivedLots: 'Nenhum lote arquivado.',
  emptyBids: 'Nenhum lance registrado ainda.',
  emptyCell: '-',
  emptyDebts: 'Nenhuma dívida registrada ainda.',
  emptyFilteredLots: 'Nenhum lote atende a esses filtros.',
  emptyGroupDecisions: 'Nenhuma decisão votada ainda.',
  emptyGroups: 'Crie um grupo para acompanhar lotes com seus sócios.',
  emptyInvitations:
    'Nenhum convite encontrado nesta conta. Confira o e-mail do convite ou peça ao admin que convide de novo.',
  emptyNotifications: 'Nada novo nos seus grupos.',
  emptyOpportunities:
    'Ainda não há lotes. Importe a lista da CAIXA de um estado ou adicione um lote à mão.',
  emptyReviews: 'Nenhuma revisão registrada ainda.',
  emptySearchHelp:
    'A busca considera o número do lote, o bairro e a matrícula. Tente outro termo ou limpe a busca para ver todos os lotes.',
  emptyTerms: 'Nenhum termo com esse nome.',
  estimatedSale: 'Venda estimada',
  evidence: 'Evidência',
  exampleNote: 'Exemplo de estado, valores ilustrativos.',
  exampleShort: 'Valores ilustrativos.',
  exitRule: 'Regra para sair antes da venda',
  expectedFormat: 'Ver o formato esperado',
  expectedFormatNote: '12 colunas · o cabeçalho é validado antes de gravar',
  exportDossier: 'Exportar dossiê',
  exportDossierText:
    'O PDF sai com as seções que estão abertas no dossiê, em papel A4 e no tema claro.',
  factSaved: 'Dado salvo.',
  failedHelp:
    'Seus lances e os dados do grupo estão salvos. Nada foi alterado no lote. Se o problema continuar, tente de novo ou volte para a lista de lotes.',
  failedTitle: 'Algo deu errado do nosso lado',
  fgtsAcceptance: 'FGTS',
  fieldHistory: 'Todas as versões deste valor',
  figureMaximumBid: 'Maior lance para o alvo',
  figureReturn: 'Retorno sobre o custo',
  figureTarget: 'Alvo do grupo',
  figureTotalCost: 'Custo total',
  fileLine: 'Linha',
  filledByPostalCode: 'Veio do CEP. Para mudar, altere o CEP.',
  filterApartment: 'Apartamento',
  filterArea: 'Área',
  filterAuctionDays: 'Leilão em até (dias)',
  filterBathrooms: 'Banheiros',
  filterBedrooms: 'Quartos',
  filterElevator: 'Só com elevador',
  filterGroundFloor: 'Só térreo',
  filterGroupAuction: 'Local e leilão',
  filterGroupProperty: 'Imóvel',
  filterGroupValues: 'Valores',
  filterGroupVerdict: 'Veredito e quadro',
  filterKeepUnknown: 'Incluir os lotes em que esse dado não foi informado',
  filterKeepUnknownHelp:
    'Vale para quartos, banheiros, andar, elevador, área, desconto e data do leilão. A lista da CAIXA não informa banheiros nem elevador, então sem esta opção esses filtros escondem os lotes que ninguém preencheu.',
  filterLots: 'Filtrar a lista',
  filterMaximumArea: 'Área máxima',
  filterMaximumPrice: 'Preço máximo',
  filterMinimumArea: 'Área mínima',
  filterMinimumDiscount: 'Desconto mínimo (%)',
  filterMinimumPrice: 'Preço mínimo',
  filterPrice: 'Preço',
  filters: 'Filtros',
  financingAcceptance: 'Financiamento',
  fine: 'Multa',
  firstGroupText:
    'Um grupo reúne sócios que dividem a compra. Você entra num grupo por convite enviado por um sócio, para o seu e-mail. Não há página pública.',
  firstGroupTitle: 'Você ainda não está em nenhum grupo',
  firstStagePrice: 'Preço mínimo da 1ª praça',
  floor: 'Andar',
  floorHint: 'Número inteiro de 0 a 99. 0 indica térreo.',
  foreignListHelp:
    'O Knockdown procura uma linha de cabeçalho com estas colunas, em qualquer ordem:',
  foreignListTitle: 'Este arquivo não é uma lista da CAIXA',
  formula: 'Fórmula',
  garage: 'Vagas de garagem',
  generatePdf: 'Gerar PDF',
  generatedBy: 'Gerado por',
  goBack: 'Voltar',
  goToLots: 'Ir para lotes',
  gridLayout: 'Ver em grade',
  groundFloor: 'Térreo',
  groupCreated: 'Grupo criado com sucesso.',
  groupDecisions: 'Decisões do grupo',
  groupDecisionsNote: 'cada voto guarda a regra em vigor',
  groupName: 'Nome do grupo',
  groupNameHint: 'O nome aparece no seletor de grupos, nos convites e no e-mail do convite.',
  groupNameLabel: 'Nome',
  groupNamePlaceholder: 'Ex.: Grupo Aracaju',
  groupRenamed: 'Grupo renomeado.',
  groupSettings: 'Membros e premissas',
  groupTarget: 'Alvo do grupo',
  groupValue: 'Valor do grupo',
  groupVote: 'Voto do grupo',
  groups: 'Grupos',
  heldNote:
    'Os movimentos automáticos deste card estão parados até um membro avançá-lo ou retomá-los.',
  history: 'Histórico',
  import: 'Importar',
  importFile: 'Arquivo da lista da CAIXA (.csv)',
  importHelp:
    'Baixe a lista de um estado no site da CAIXA e envie o arquivo aqui. O Knockdown nunca acessa o site da CAIXA sozinho.',
  importProgress: 'Enviando a lista em partes',
  importResult: 'Resultado da importação',
  importStoppedHelp:
    'As partes já enviadas foram salvas. Envie o mesmo arquivo de novo para terminar. Os lotes que já estão no Knockdown não se repetem.',
  importStoppedTitle: 'A importação parou no meio',
  imports: 'Importações',
  includeCostSheet: 'Incluir planilha de custos',
  includeHistory: 'Incluir histórico',
  incomeTaxNote:
    'O IR incide sobre o ganho sem abater condomínio, IPTU e desocupação. Pode haver isenção: único imóvel vendido por até R$ 440 mil sem outra venda em cinco anos, vendas de até R$ 35 mil no mês, ou o valor reinvestido em outro imóvel residencial em 180 dias. Confirme com um contador.',
  interest: 'Juros',
  invitationDeclined: 'Convite recusado.',
  invitationHint: 'Convites pendentes podem ser reenviados ou cancelados pelo admin.',
  invitationSent: 'Convite enviado. A pessoa aparece como pendente até aceitar.',
  inviteByEmail: 'Convidar por e-mail',
  join: 'Entrar neste negócio',
  joinWithInvitation: 'Entrar com convite',
  joinWithInvitationNote:
    'O admin de um grupo convida pelo seu e-mail. Os convites para o e-mail desta conta aparecem aqui. Não existe código público para entrar.',
  joinWithInvite: 'Entrar com convite',
  kind: 'Tipo de imóvel',
  kinds: 'Tipos de imóvel',
  label: 'Nome',
  laneAnalysis: 'Em análise',
  laneAnalysisNote: 'Passou na triagem e está em análise ou diligência',
  laneBid: 'Lance',
  laneBidNote: 'Lance feito ou lote arrematado',
  laneReady: 'Pronto para lance',
  laneTriage: 'A triar',
  lastRun: 'Última execução',
  latestListMissing: 'Fora da última lista',
  layoutChoice: 'Forma de mostrar os lotes',
  limitingMember: 'Limita o grupo',
  link: 'Link',
  linkPending: 'falta o link',
  linkSourceName: 'link',
  linksSaved: 'Links salvos.',
  listAvailable: 'A lista pode ser baixada sem upload',
  listDownload: 'Download diário da lista da CAIXA',
  listLayout: 'Ver em lista',
  listRefused: 'A CAIXA recusou o download. Continue enviando o arquivo manualmente',
  loading: 'Carregando…',
  loadingMoreLots: 'Carregando mais lotes…',
  loadingMoreLotsFailed: 'Não deu para carregar mais lotes.',
  locationPending: 'Localização pendente',
  lockedByImport: 'Veio da importação da CAIXA e fica bloqueado.',
  lotActivity: 'Tudo o que foi registrado neste lote',
  lotBids: 'Lances deste lote',
  lotFacts: 'Dados do lote e suas evidências',
  lotLinkHint:
    'Cole o link da página do lote. Lemos o anúncio e preenchemos o formulário para você conferir.',
  lotMoved: 'Lote movido.',
  lotPage: 'Lote',
  lotPhoto: 'Foto da CAIXA de',
  lotPhotos: 'Fotos do lote',
  lotStatus: 'Situação do lote',
  lotUpdated: 'Lote atualizado.',
  lots: 'Lotes',
  lotsChanged: 'Alterados',
  lotsChecked: 'Lotes conferidos',
  lotsCreated: 'Novos',
  lotsDelisted: 'Saíram da lista',
  lotsSkipped: 'Fora da busca salva',
  lotsUnchanged: 'Sem mudança',
  lotsWorthwhile: 'Lotes que valem a pena',
  makeAdmin: 'Tornar admin',
  makePartner: 'Tornar sócio',
  manualEntry: 'Registrar manualmente',
  manualImport: 'Importar manualmente',
  manualImportNote:
    'A importação automática continua sendo o padrão. O envio manual é exceção: corrige uma falha do dia ou traz um estado que não veio.',
  markFromText: 'Marcar pelo texto',
  maximumBidForTarget: 'Lance máximo para a meta:',
  maximumContribution: 'Aporte máximo',
  maximumPrice: 'Preço máximo',
  medianDecision: 'Tempo mediano da importação à decisão da triagem',
  member: 'Membro',
  memberActions: 'Ações do membro',
  members: 'Membros',
  menu: 'Menu',
  metric: 'Item',
  minimumBid: 'Lance mínimo',
  minimumDiscount: 'Desconto mínimo',
  missingInput: 'Não calculado, falta',
  missingPageHelp:
    'O endereço pode estar errado ou a página foi movida. Seus lotes, lances e dados do grupo continuam salvos.',
  missingPageTitle: 'Esta página não existe',
  moneyHint: 'Apenas números. Ex.: 82.000,00',
  moneySuffix: '(R$)',
  monthsColumn: 'Meses',
  monthsToSale: 'Meses até a venda',
  mortgageCreditorNotified: 'O credor da hipoteca foi intimado?',
  move: 'Mover',
  moveTo: 'Mover para',
  myGroups: 'Meus grupos',
  mySearches: 'Minhas buscas',
  mySearchesEmpty: 'Nenhuma busca salva ainda.',
  mySearchesHint: 'Fica salva só para você, em qualquer aparelho.',
  myShare: 'Minha cota',
  navigation: 'Navegação',
  neededReviews: 'Revisões que este lote precisa',
  needsLawyer: 'Precisa de advogado',
  neighborhood: 'Bairro',
  neighborhoodAboveWarning:
    'A avaliação da CAIXA deste lote está bem acima da dos vizinhos. A estimativa de venda pela avaliação pode estar alta.',
  neighborhoodAppraisal: 'Avaliação da CAIXA deste lote',
  neighborhoodLots: 'lotes',
  neighborhoodMedian: 'mediana do bairro',
  neighborhoodSuggestions: 'Bairros já usados no grupo',
  nextAuction: 'Próximo leilão',
  nextPage: 'Próxima',
  nextPhoto: 'Próxima foto',
  note: 'Observação',
  notesPrefix: 'Obs.:',
  nothingPending: 'Nada pendente para conferir.',
  noticeKind: 'Tipo de edital',
  noticeLink: 'Link do edital',
  notifications: 'Notificações',
  occupancy: 'Ocupação declarada',
  offlineText: 'Sem conexão. Mostrando os últimos dados salvos.',
  onboardingAccess:
    'Seu acesso é a sua conta Google, não há senha para criar. Você vê só os lotes deste grupo: o Knockdown não tem página pública e ninguém de fora vê estes números.',
  onboardingClassAbsent: 'Ausente',
  onboardingClassAbsentNote: 'vira "não calculado"',
  onboardingClassConfirmed: 'Confirmado',
  onboardingClassConfirmedNote: 'tem fonte, autor e data',
  onboardingClassFooter:
    'Cálculo é outro eixo: o veredito é cálculo sobre hipóteses, não recomendação.',
  onboardingClassLabel: 'Os números têm classe',
  onboardingClassTitle: 'Antes de acreditar, veja a forma.',
  onboardingClassUnconfirmed: 'Não confirmado',
  onboardingClassUnconfirmedNote: 'relato, premissa ou padrão',
  onboardingIdentity: 'Identidade',
  onboardingInvitation: 'Ana Ribeiro te convidou por e-mail em 12/03.',
  onboardingLimitAdvice: 'Não dá parecer',
  onboardingLimitAdviceText: 'advogado e contador são registrados por um sócio, com nome e escopo',
  onboardingLimitBid: 'Não dá lance',
  onboardingLimitBidText:
    'o titular registra o lance depois que ele acontece, no site do leiloeiro',
  onboardingLimitMoney: 'Não guarda dinheiro',
  onboardingLimitMoneyText: 'o dinheiro fica na conta que o grupo escolher, fora do produto',
  onboardingNextClasses: 'Cada número tem classe',
  onboardingNextClassesNote: 'e o veredito diz a regra do grupo e o preço em que foi calculado',
  onboardingNextFirstStep: 'O primeiro passo destrava tudo',
  onboardingNextFirstStepNote:
    'sem premissas salvas, todo veredito fica incompleto e a automação não move card',
  onboardingNextGroups: 'Você só vê os seus grupos',
  onboardingNextGroupsNote:
    'cada lote é uma oportunidade, com edital, matrícula e evidência por valor',
  onboardingNextLabel: 'O que vem depois',
  onboardingSkip: 'ver o grupo primeiro',
  onboardingStepFirst: 'O primeiro passo',
  onboardingStepGroup: 'Você no grupo',
  onboardingStepNumbers: 'Como ler os números',
  onboardingStepView: 'O que você vê',
  onboardingWhy: 'por que o passo 4 importa',
  onboardingWhyText:
    'Com as premissas vazias, os 293 lotes apareceram como "incompleto" e nenhum card se move.',
  openAssumptions: 'Ajustar as premissas',
  openGroup: 'Ver detalhes',
  openListing: 'Ver anúncio',
  openMap: 'Ver no mapa',
  openOriginal: 'Abrir no site original',
  opportunityAdded: 'Lote registrado.',
  otherDebtWhat: 'Qual é a dívida',
  outsideDeal: 'fora deste negócio',
  outsideDealNote: 'não entrou, então não vota nem aporta aqui',
  pages: 'Páginas',
  parkingSpaces: 'Vagas',
  partOfAggregate: 'Parte da linha a detalhar',
  partnerRole: 'sócio',
  partners: 'Sócios',
  pausedRule: 'O Knockdown não move cards sozinho até o grupo salvar o alvo.',
  pausedText:
    'o Knockdown não move cards sozinho até o grupo salvar o alvo, a triagem por voto continua valendo',
  pausedTitle: 'Automação pausada',
  paymentMethod: 'Forma de pagamento',
  paymentRules: 'Regras de pagamento',
  pendingTitle: 'Pendências',
  perSquareMeter: '/m²',
  perYear: 'ao ano',
  photoMissing: 'Foto indisponível',
  pilotMetrics: 'Métricas do piloto',
  pipeline: 'Quadro',
  pipelineColumn: 'Coluna do quadro',
  pipelinePaused:
    'Automação pausada desde a última importação: o grupo ainda não salvou o alvo, então nenhum card se move sozinho. Os votos de triagem continuam valendo.',
  plannedBid: 'Lance planejado',
  pocketBidLimit: 'Lance máximo pelo bolso',
  pocketCeiling: 'Teto pelo bolso',
  postalCode: 'CEP',
  postalCodeHint: 'Digite o CEP para preencher o endereço.',
  postalCodeLooking: 'Buscando o endereço…',
  previousPhoto: 'Foto anterior',
  price: 'Preço',
  pricePending: 'Preço pendente',
  pricePerSquareMeter: 'Preço do m² (R$)',
  principal: 'Valor principal',
  principalHint: 'Valor da dívida sem multa e juros.',
  privateAreaLabel: 'Área privativa (m²)',
  productName: 'knockdown',
  profession: 'Profissão',
  professionalName: 'Nome do profissional',
  professionalReviews: 'Revisões profissionais',
  profit: 'Lucro',
  profitShare: 'Parte do lucro',
  propertyNumber: 'Número do imóvel',
  propertyRecordLink: 'Link da matrícula',
  propertySummary: 'Resumo do imóvel',
  propertyTaxSteps:
    'Ainda não há conexão com a prefeitura. Consulte o imóvel no portal da prefeitura e registre cada ano com o valor principal, a multa e os juros.',
  purchaseStructure: 'Estrutura da compra',
  purchaseStructurePending: 'Pendente até um advogado revisar',
  quickTriage: 'Lotes triados em até dois dias depois da importação',
  rate: 'Taxa',
  readText: 'Ler o texto',
  readingEmpty:
    'O link foi lido, mas não encontramos valores para sugerir. Preencha os campos à mão.',
  readingFailed:
    'Não foi possível ler o link. Ele continua salvo. Cole o texto do anúncio ou edital para tentar extrair os dados.',
  readingNow: 'Lendo o link…',
  readingPasteLabel: 'Se o link não abrir, cole aqui o texto do anúncio ou do edital',
  readingTitle: 'Ler do link ou do texto',
  reason: 'Motivo',
  recordBid: 'Registrar lance',
  recordClear: 'Nenhum alerta com o que foi registrado da matrícula e do edital.',
  recordFlags: 'Também aparece na matrícula',
  recordNumberLabel: 'Matrícula',
  recordReading: 'Matrícula e edital',
  recordReadingSaved: 'Leitura da matrícula e do edital salva.',
  recordRisk: 'Risco geral',
  recordRiskPill: 'Matrícula',
  recordText: 'Texto da matrícula',
  recordTextHelp:
    'Cole o texto da matrícula e toque em Marcar pelo texto. As marcações são sugestões: confira antes de salvar.',
  referenceDate: 'Data da consulta',
  referenceDateHint: 'O dia em que os valores foram consultados.',
  registerBid: 'Registrar lance',
  registrationNumber: 'Número de registro',
  rejectedRows: 'Linhas não lidas',
  rejectedRowsHelp:
    'O Knockdown nunca adivinha uma linha que não consegue ler. Corrija a linha no arquivo e importe de novo, ou adicione o lote à mão.',
  remove: 'Remover',
  removeBid: 'Remover lance',
  removeBidText:
    'Tem certeza que deseja remover este lance? A remoção fica registrada em O que mudou, com autor e data.',
  removeFilter: 'Remover o filtro',
  removeMember: 'Remover do grupo',
  removeSearch: 'Remover busca',
  resaleChecklist: 'Para revender: documentos que o comprador vai pedir',
  resendInvitation: 'Reenviar convite',
  resetFilters: 'Limpar filtros',
  restartOnboarding: 'Reiniciar onboarding',
  restore: 'Desarquivar',
  result: 'Resultado',
  resumeMoves: 'Retomar os movimentos automáticos',
  returnCeiling: 'Teto pelo retorno',
  returnOnBid: 'Retorno sobre o lance',
  returnOnTotalCost: 'Retorno sobre o custo total',
  reviewAdded: 'Revisão registrada.',
  reviewed: 'Revisado',
  reviewedByLawyer: 'Revisado por advogado',
  reviewedOn: 'Data da revisão',
  role: 'Papel',
  roleNowPartner: 'Seu papel agora é sócio. As ações de admin saíram da tela.',
  ruler: 'Régua do negócio',
  rulerHelp: 'Arraste o martelo ou use as setas do teclado para testar um lance.',
  rulesAndAutomation: 'Regras e automação',
  rulesSaved: 'Regras salvas.',
  runChanged: 'Alterados',
  runDelisted: 'Fora',
  runFile: 'Arquivo',
  runFileNote: 'Os arquivos enviados ficam guardados por 90 dias.',
  runHistory: 'Execuções',
  runNew: 'Novos',
  runNotes: 'Observações',
  runRejected: 'Rejeitados',
  runSimulation: 'Simular',
  runWhen: 'Quando',
  saleDrop: 'O preço de venda pode cair',
  saleObject: 'O que vai a leilão',
  salePrice: 'Preço de venda',
  saleTerms: 'Condições de venda',
  saleTermsHistory: 'Todas as versões das condições de venda',
  saleTermsSaved: 'Condições de venda salvas.',
  saleType: 'Modalidade de venda',
  saleTypes: 'Modalidades de venda',
  save: 'Salvar',
  saveChanges: 'Salvar alterações',
  saveThisSearch: 'Nova busca',
  savedSearch: 'Busca salva',
  savedSearchUpdated: 'Busca salva atualizada.',
  scenario: 'Cenário',
  scenarioCase: 'Cenário',
  scenarioCases: 'Cenários',
  scenarioSaved: 'Cenário ajustado.',
  scope: 'Escopo e conclusão',
  searchLots: 'Lote, bairro ou matrícula',
  searchName: 'Nome da busca',
  searchRemoveFailed: 'Não deu para remover a busca. Tente de novo.',
  searchRemoved: 'Busca removida.',
  searchSaveFailed: 'Não deu para salvar a busca. Tente de novo.',
  searchSavedHere: 'Busca salva.',
  searchSubmit: 'Buscar',
  searchTerm: 'Buscar termo',
  seeAllGroups: 'Ver todos',
  select: 'Selecionar',
  selectShownLots: 'Selecionar todos os lotes mostrados',
  sendCsv: 'Enviar a lista da CAIXA (.csv)',
  sendCsvNote: 'por estado · o arquivo que você baixou',
  sendInvitation: 'Enviar convite',
  sensitivity: 'Sensibilidade',
  sessionExpiredHelp: 'Entre de novo para continuar de onde parou.',
  sessionExpiredTitle: 'Sua sessão expirou',
  shareMode: 'Cotas',
  sharesMissing: 'Faltam:',
  sharesOver: 'Sobram:',
  shortfall: 'Falta',
  showcaseNote:
    'Tela de teste com o visual novo. Os filtros, a ordem e os votos são os mesmos da lista.',
  signInHelp:
    'Entre com a sua conta do Google para usar o Knockdown. Se esta página continuar aparecendo, o login deste endereço ainda não foi configurado.',
  signInTitle: 'Entrar',
  signInWithGoogle: 'Entrar com Google',
  signOut: 'Sair',
  simulateGroup: 'Simular outro grupo',
  simulationNote: 'Nada aqui altera o negócio salvo.',
  simulationResult: 'Grupo simulado',
  skipLink: 'Pular para o conteúdo',
  sortLots: 'Ordenar por',
  source: 'Fonte',
  sourceLink: 'Link da fonte',
  sourcePending: 'Fonte pendente',
  stageDate: 'Data da praça',
  stagePrice: 'Lance mínimo',
  stageTime: 'Horário da praça',
  stagesPending: 'Nenhuma praça registrada',
  state: 'Estado',
  states: 'Estados, separados por vírgula',
  street: 'Logradouro',
  suggestedPerson: 'Pessoa sugerida',
  suggestedSale: 'Venda sugerida',
  tabCheck: 'Conferir',
  tabDecide: 'Decidir',
  targetProfit: 'Lucro desejado',
  targetReturn: 'Retorno mínimo sobre o custo total (%)',
  targetSaved: 'Alvo do grupo salvo.',
  targetShort: 'meta',
  taskAffects: 'Afeta',
  taskNeeds: 'Precisa de',
  taskReason: 'Por quê',
  tasks: 'Pendências abertas',
  terms: 'Termos e privacidade',
  termsContact: 'privacidade@knockdown.com.br',
  termsContactTitle: 'Contato',
  termsUpdated: 'Atualizado em 12/03. Versão 1.0.',
  textSourceName: 'texto colado',
  theme: 'Tema',
  themeDark: 'Escuro',
  themeDevice: 'Dispositivo',
  themeLight: 'Claro',
  timing: 'Quando é pago',
  todayAuctionsPrefix: 'Praças nos próximos 7 dias:',
  todayBelowTarget: 'Abaixo do alvo',
  todaySummary: 'Resumo de hoje',
  todayWorthwhileLater: 'Valem só na próxima praça',
  todayWorthwhileNow: 'Valem a pena agora',
  total: 'Total',
  totalAreaLabel: 'Área total (m²)',
  totalCost: 'Custo total',
  triage: 'Triagem',
  triageAnalyze: 'Analisar',
  triageColumn: 'Triagem',
  triageDiscard: 'Descartar',
  tryAgain: 'Tentar de novo',
  tryShowcase: 'Testar o visual novo',
  typedShare: 'Cota digitada (%)',
  undo: 'Desfazer',
  unknownAnswer: 'Não sei',
  unknownKeptChip: 'Inclui dados não informados',
  value: 'Valor',
  valuePending: '—',
  verdict: 'Veredito',
  verdictAtBid: 'no lance de',
  verdictEyebrow: 'Veredito · cálculo sobre hipóteses',
  verdictLossReason: 'Pelas premissas, dá prejuízo já no lance mínimo.',
  verdictMaximumBid: 'Lance máximo para a meta',
  verdictMissing: 'Para o veredito, falta',
  verdictNeedsPrice: 'Falta o preço do lote.',
  verdictNeedsTarget: 'Falta a meta de retorno nas premissas do grupo.',
  verdictNote:
    'Conta feita com as premissas do grupo, no menor lance mínimo ainda por vir. É um cálculo sobre hipóteses, não uma recomendação.',
  verdictReturn: 'retorno',
  verdictRiskReason:
    'A conta fecha, mas a matrícula ou o edital trazem um risco que pede advogado. Veja os alertas.',
  verdictStages: 'Próximas praças',
  verdictTarget: 'alvo',
  viewCards: 'Cards',
  viewLabel: 'Alternar visualização',
  viewTable: 'Tabela',
  vocabulary: 'Vocabulário',
  vocabularySubtitle: 'Termos usados no Knockdown, em ordem alfabética',
  vote: 'Votação',
  voteAgainst: 'Contra',
  voteAgainstShort: 'não',
  voteFor: 'A favor',
  voteForShort: 'sim',
  voteWaiting: 'esperando',
  waitingFor: 'Esperando',
  waitingForReview: 'Esperando revisão',
  weeklyTriage: 'Lotes triados por semana, pela segunda-feira que abre a semana',
  whoBinds: 'Quem prende',
  wholeNumberHint: 'Só número inteiro. Vazio mostra todos.',
  yourName: 'Seu nome',
} as const;

export const problemTexts: Readonly<Record<string, string>> = {
  'acceptance-without-source': 'Diga de onde vem a resposta sobre financiamento ou FGTS.',
  active: 'Este lote não está arquivado.',
  'admin-only': 'Só o admin do grupo pode fazer isso.',
  'already-invited': 'Essa pessoa já tem um convite pendente para este grupo.',
  'already-member': 'Essa pessoa já é membro do grupo.',
  amount: 'Um valor está negativo ou não é um número válido.',
  answered: 'Este convite já foi respondido ou cancelado.',
  'appraisal-date': 'Digite uma data válida para o laudo.',
  archived: 'Este lote está arquivado. Desarquive antes de mudar a etapa.',
  'attachment-count': 'Digite a quantidade de penhoras como um número inteiro.',
  bid: 'Digite o valor do lance e escolha a situação.',
  'bid-confirmation':
    'Confirme o lance feito antes de registrá-lo. Confira o teto e o lucro com esse valor.',
  'bid-deposit': 'A caução precisa ser um valor de zero ou mais.',
  'bid-owner': 'Só quem registrou este lance pode desfazê-lo.',
  'bid-stage': 'Escolha uma praça válida.',
  'ceiling-missing': 'Ainda não há teto para votar. Complete o cenário e as premissas do lote.',
  checklist: 'Escolha um item do checklist e a situação dele.',
  'checklist-item': 'Esse item do checklist não vale para a modalidade de venda deste lote.',
  city: 'Digite a cidade.',
  'city-price':
    'Cada cidade precisa de nome, UF com duas letras e um valor de zero ou mais por m².',
  'class-without-value': 'Digite o valor ou marque que ele está faltando.',
  column: 'Escolha a coluna para onde o card vai.',
  comparable: 'Escolha onde fica o imóvel do anúncio.',
  'comparable-area':
    'Digite a área do anúncio em m², maior que zero. Para sugerir o preço, o lote também precisa de área.',
  'comparable-date': 'Digite a data em que o anúncio foi consultado.',
  'comparable-link': 'Cole o link do anúncio, começando com http.',
  'comparable-price': 'Digite o preço pedido no anúncio, maior que zero.',
  'confirmation-without-source': 'Um valor confirmado precisa da fonte.',
  'contract-balance': 'O saldo do contrato não pode ser negativo.',
  contributions: 'Digite pelo menos um aporte, cada um de zero ou mais.',
  'cross-origin': 'Pedidos de outro site não podem alterar dados.',
  debt: 'Escolha o tipo da dívida, a situação e quem paga.',
  'debt-amounts':
    'Digite o valor principal, a multa e os juros. Nenhum pode ser negativo, e o total precisa ser maior que zero.',
  'debt-source': 'Diga onde a dívida foi encontrada.',
  'debt-year': 'Digite um ano válido para a dívida.',
  'display-name': 'Digite um nome de 1 a 40 caracteres.',
  duplicate: 'Este lote já está no grupo.',
  email: 'Digite um e-mail válido.',
  failed:
    'O Knockdown encontrou um erro e parou. Tente de novo e, se falhar outra vez, os logs do Worker no painel da Cloudflare mostram a causa.',
  field: 'Escolha o dado a registrar e como ele é conhecido.',
  file: 'Escolha o arquivo da lista da CAIXA para importar.',
  floor: 'Digite um andar de 0 a 99.',
  'group-name': 'Digite um nome de 1 a 60 caracteres.',
  'group-role': 'Escolha admin ou sócio.',
  'invitation-failed':
    'Não foi possível enviar o convite. Confira o endereço de e-mail e tente de novo. Nenhum convite foi enviado.',
  'itemized-kind': 'A linha a detalhar não pode ser marcada como parte dela mesma.',
  label: 'Digite um nome para a linha de custo.',
  'last-admin': 'O grupo precisa de pelo menos um admin.',
  link: 'Cole um link público que comece com http:// ou https://.',
  'link-missing': 'Cole o link do lote ou escolha Registrar manualmente.',
  'link-unread':
    'Ainda não há dados lidos deste link. Cole o texto do anúncio ou escolha Registrar manualmente.',
  'list-part':
    'O navegador enviou uma parte da lista que o Knockdown não entendeu. Recarregue a página e envie o arquivo de novo.',
  'list-report':
    'O navegador enviou o resumo da importação num formato que o Knockdown não entendeu. Recarregue a página e envie o arquivo de novo.',
  locked: 'Este dado veio da importação e não pode ser editado aqui.',
  member: 'Escolha um membro deste negócio e digite um aporte válido.',
  missing: 'Esta página não existe ou é de outro grupo.',
  'months-to-sale': 'Digite os meses até a venda como um número inteiro de zero ou mais.',
  name: 'Digite um nome.',
  percentage: 'Digite um percentual de 0% a 100%.',
  person: 'Essa pessoa não é membro deste grupo.',
  'postal-code': 'Digite um CEP com 8 números.',
  profession: 'Escolha a profissão de quem revisou.',
  'professional-name': 'Digite o nome do profissional.',
  'reason-required': 'Diga por que o card volta ou sai do quadro.',
  'record-reading': 'Confira o que vai a leilão e a quantidade de penhoras.',
  'reference-date': 'Digite a data a que os valores da dívida se referem.',
  'registration-number': 'Digite o número de registro do profissional.',
  'request-body':
    'O navegador enviou dados que o Knockdown não entendeu. Recarregue a página e tente de novo.',
  'review-date': 'Digite a data da revisão.',
  rule: 'Escolha uma regra de decisão para este assunto.',
  'sale-price-source': 'Um preço de venda confirmado precisa da fonte.',
  'sale-terms': 'Responda as perguntas sobre financiamento, FGTS e ocupação.',
  'same-column': 'O card já está nessa coluna.',
  scope: 'Descreva o que o profissional revisou.',
  'search-name': 'Dê um nome para a busca.',
  selection: 'Escolha de 1 a 200 lotes deste grupo, sem repetir.',
  'share-mode': 'Escolha como dividir as cotas.',
  'signed-out': 'A sua sessão terminou. Entre de novo para continuar.',
  source: 'Um custo confirmado precisa da fonte.',
  'stage-date': 'Digite uma data válida para cada praça.',
  'stage-order': 'Coloque as praças em ordem de data.',
  'stage-price': 'O lance mínimo de uma praça não pode ser negativo.',
  'stage-time': 'Digite um horário válido para cada praça.',
  state: 'Digite o estado com duas letras, como SE.',
  status: 'Escolha uma situação que combine com este lance.',
  subjects: 'Escolha só assuntos que esta profissão cobre neste lote.',
  'target-profit': 'Digite o lucro desejado como um valor.',
  undo: 'Este card não tem movimento automático para desfazer.',
  'value-kind': 'Esse tipo de valor não serve para este dado.',
  'value-out-of-range': 'Esse valor está fora do intervalo que este dado aceita.',
  'value-without-class': 'Escolha como o valor é conhecido.',
  vote: 'Escolha o que está votando e o seu voto.',
};

export function acceptanceLabel(acceptance: Acceptance): string {
  switch (acceptance) {
    case Acceptance.ACCEPTED:
      return 'Aceito neste lote';
    case Acceptance.PENDING:
      return 'Não confirmado';
    case Acceptance.REFUSED:
      return 'Não aceito neste lote';
  }
}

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

export function bidStatusLabel(status: BidStatus): string {
  switch (status) {
    case BidStatus.LOST:
      return 'Perdido';
    case BidStatus.OUTBID:
      return 'Superado';
    case BidStatus.PLACED:
      return 'Feito';
    case BidStatus.PLANNED:
      return 'Planejado';
    case BidStatus.WITHDRAWN:
      return 'Retirado';
    case BidStatus.WON:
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

export function pipelineColumnLabel(column: PipelineColumn): string {
  switch (column) {
    case PipelineColumn.BID_PLACED:
      return 'Lance feito';
    case PipelineColumn.DILIGENCE:
      return 'Diligência';
    case PipelineColumn.DISCARDED:
      return 'Descartado';
    case PipelineColumn.DISCOVERED:
      return 'Descoberto';
    case PipelineColumn.IN_ANALYSIS:
      return 'Em análise';
    case PipelineColumn.READY_TO_BID:
      return 'Pronto para lance';
    case PipelineColumn.WON:
      return 'Arrematado';
  }
}

export function pipelineRuleLabel(column: PipelineColumn): string {
  switch (column) {
    case PipelineColumn.BID_PLACED:
      return 'Um lance foi registrado como feito';
    case PipelineColumn.DILIGENCE:
      return 'Os links do edital e da matrícula estão registrados';
    case PipelineColumn.DISCARDED:
      return 'A triagem rejeitou, ou um membro descartou com um motivo';
    case PipelineColumn.DISCOVERED:
      return 'Importado ou digitado, e dentro da busca salva';
    case PipelineColumn.IN_ANALYSIS:
      return 'Passou na triagem';
    case PipelineColumn.READY_TO_BID:
      return 'Sem pendência crítica, com teto, e todos votaram pelo lance';
    case PipelineColumn.WON:
      return 'Um lance foi registrado como arrematado';
  }
}

export function checklistLabel(item: ChecklistItem): string {
  switch (item) {
    case ChecklistItem.APPEAL_RISK:
      return 'Recursos pendentes contra a venda';
    case ChecklistItem.AREA_AND_REGULARIZATION:
      return 'Área e regularização da construção';
    case ChecklistItem.ASSETS_INCLUDED:
      return 'Bens incluídos na unidade';
    case ChecklistItem.AUCTION_NOTICE:
      return 'Edital lido';
    case ChecklistItem.AUCTION_STAGES:
      return 'Datas da primeira e da segunda praça';
    case ChecklistItem.COMMISSION:
      return 'Comissão do leiloeiro';
    case ChecklistItem.CONDOMINIUM_DEBTS:
      return 'Dívidas de condomínio';
    case ChecklistItem.COURT_APPROVAL:
      return 'Homologação judicial da venda';
    case ChecklistItem.COURT_CASE:
      return 'Número e andamento do processo';
    case ChecklistItem.DEBT_RESPONSIBILITY:
      return 'Quem paga as dívidas segundo o edital';
    case ChecklistItem.DEPOSIT_RULES:
      return 'Regras da caução';
    case ChecklistItem.EVICTION_STEPS:
      return 'Etapas e custos da desocupação';
    case ChecklistItem.FINANCING:
      return 'Aceite de financiamento e FGTS neste lote';
    case ChecklistItem.FORMER_OWNER_PREFERENCE:
      return 'Direito de preferência do antigo dono';
    case ChecklistItem.LIENS:
      return 'Ônus na matrícula';
    case ChecklistItem.MUNICIPAL_PROPERTY_TAX:
      return 'Dívida de IPTU';
    case ChecklistItem.OCCUPANCY:
      return 'Ocupação';
    case ChecklistItem.PAYMENT_RULES:
      return 'Regras de pagamento';
    case ChecklistItem.POSSESSION_ORDER:
      return 'Ordem de imissão na posse';
    case ChecklistItem.PROPERTY_RECORD:
      return 'Matrícula atualizada';
    case ChecklistItem.PROPOSAL_RULES:
      return 'Regras da proposta';
    case ChecklistItem.REGISTRATION_COSTS:
      return 'Custos de ITBI, escritura e registro';
    case ChecklistItem.SUCCESSION_RISK:
      return 'Risco de herdar as dívidas da empresa';
  }
}

export function checklistStatusLabel(status: ChecklistStatus): string {
  switch (status) {
    case ChecklistStatus.CLEAR:
      return 'Sem problema';
    case ChecklistStatus.CONCERN:
      return 'Com problema';
    case ChecklistStatus.OPEN:
      return 'Em aberto';
  }
}

export function costGroupLabel(group: CostGroup): string {
  switch (group) {
    case CostGroup.ACQUISITION:
      return 'Aquisição';
    case CostGroup.CARRYING:
      return 'Manutenção';
    case CostGroup.EXIT:
      return 'Saída';
    case CostGroup.REGULARIZATION:
      return 'Regularização e posse';
    case CostGroup.RENOVATION:
      return 'Reforma';
    case CostGroup.TAX:
      return 'Imposto';
  }
}

export function costKindLabel(kind: CostLineKind): string {
  switch (kind) {
    case CostLineKind.AGGREGATE:
      return 'Agregado a detalhar';
    case CostLineKind.FIXED:
      return 'Fixo';
    case CostLineKind.INCOME_TAX:
      return 'Alíquota de IR sobre o ganho';
    case CostLineKind.MONTHLY:
      return 'Mensal';
    case CostLineKind.PERCENTAGE_OF_BID:
      return 'Percentual do lance';
    case CostLineKind.PERCENTAGE_OF_SALE:
      return 'Percentual do preço de venda';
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

export function debtKindLabel(kind: DebtKind): string {
  switch (kind) {
    case DebtKind.CONDOMINIUM:
      return 'Condomínio';
    case DebtKind.CONSTRUCTION_SOCIAL_SECURITY:
      return 'INSS de obra';
    case DebtKind.FIRE_SAFETY_FEE:
      return 'Taxa de bombeiros';
    case DebtKind.LAUDEMIUM:
      return 'Foro e laudêmio';
    case DebtKind.MUNICIPAL_PROPERTY_TAX:
      return 'IPTU';
    case DebtKind.OTHER:
      return 'Outra';
  }
}

export function debtPayerLabel(payer: DebtPayer): string {
  switch (payer) {
    case DebtPayer.BUYER:
      return 'O comprador';
    case DebtPayer.SALE_PROCEEDS:
      return 'O preço da venda';
    case DebtPayer.SELLER:
      return 'O vendedor';
  }
}

export function debtPeriodLabel(period: DebtPeriod): string {
  switch (period) {
    case DebtPeriod.ACQUISITION_YEAR:
      return 'Do ano da aquisição';
    case DebtPeriod.AFTER_ACQUISITION:
      return 'Dos anos depois da aquisição';
    case DebtPeriod.BEFORE_ACQUISITION:
      return 'Dos anos antes da aquisição';
    case DebtPeriod.WITHOUT_YEAR:
      return 'Sem ano';
  }
}

export function debtStatusLabel(status: DebtStatus): string {
  switch (status) {
    case DebtStatus.ACTIVE_DEBT:
      return 'Em dívida ativa';
    case DebtStatus.INSTALLMENTS:
      return 'Parcelada';
    case DebtStatus.OPEN:
      return 'Em aberto';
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

export function entryCountText(entryCount: number): string {
  return `Mostrar os ${String(entryCount)} registros`;
}

export function evidenceLabel(evidenceClass: EvidenceClass): string {
  switch (evidenceClass) {
    case EvidenceClass.CONFIRMED:
      return 'Confirmado';
    case EvidenceClass.HYPOTHESIS:
      return 'Hipótese';
    case EvidenceClass.MISSING:
      return 'Faltando';
    case EvidenceClass.REPORTED:
      return 'Informado';
  }
}

export function hoursText(hourCount: number | null): string {
  return hourCount == null ? '' : `${String(hourCount)} horas`;
}

export function groupProblemLabel(problem: GroupProblem): string {
  switch (problem) {
    case GroupProblem.BIDDER_COUNT:
      return 'Escolha exatamente um titular do lance';
    case GroupProblem.MEMBER_COUNT:
      return 'Um negócio precisa de pelo menos dois membros';
    case GroupProblem.MISSING_CONTRIBUTION:
      return 'Todo membro precisa de um aporte máximo';
    case GroupProblem.TYPED_SHARES_TOTAL:
      return 'As cotas digitadas precisam somar 100,00%';
  }
}

export function linkKindLabel(kind: LinkKind): string {
  switch (kind) {
    case LinkKind.NOTICE:
      return 'Edital';
    case LinkKind.PROPERTY_RECORD:
      return 'Matrícula';
    case LinkKind.SOURCE:
      return 'Link da fonte';
  }
}

export function lotFieldLabel(field: LotField): string {
  switch (field) {
    case LotField.APPRAISAL_VALUE:
      return 'Valor de avaliação';
    case LotField.BATHROOMS:
      return 'Banheiros';
    case LotField.DISCOUNT:
      return 'Desconto';
    case LotField.ELEVATOR:
      return 'Elevador';
    case LotField.FLOOR:
      return 'Andar';
    case LotField.PRICE:
      return 'Preço';
    case LotField.PRIVATE_AREA:
      return 'Área privativa';
    case LotField.SALE_TYPE:
      return 'Modalidade de venda';
    case LotField.TOTAL_AREA:
      return 'Área total';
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

export function selectLotText(title: string): string {
  return `Selecionar ${title}`;
}

export function selectedLotsText(count: number): string {
  return count === 1 ? '1 lote selecionado' : `${String(count)} lotes selecionados`;
}

export function applyToSelectedText(count: number): string {
  return count === 1 ? 'Aplicar ao lote selecionado' : `Aplicar aos ${String(count)} selecionados`;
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
    return 'Escolha os estados da busca salva, nas regras da triagem, para o Knockdown conferir todo dia às 06:00 de Brasília se a CAIXA libera a lista.';
  }
  return `Confere todo dia às 06:00 de Brasília se a CAIXA libera a lista de ${states.join(', ')}. Depois da primeira execução, o resultado aparece em O que mudou.`;
}

export function emptySearchTitle(searchText: string): string {
  return `Nenhum lote encontrado para "${searchText}"`;
}

export function assumedLotText(count: number): string {
  if (count === 0) {
    return 'Nenhum lote ativo usa estas premissas agora.';
  }
  return count === 1 ? 'Afeta 1 lote ativo.' : `Afeta ${String(count)} lotes ativos.`;
}

export function archivedDoneText(count: number): string {
  return count === 1 ? '1 lote arquivado.' : `${String(count)} lotes arquivados.`;
}

export function notificationsLabel(unreadCount: number): string {
  if (unreadCount === 0) {
    return copy.notifications;
  }
  return unreadCount === 1
    ? `${copy.notifications}, 1 nova`
    : `${copy.notifications}, ${String(unreadCount)} novas`;
}

export function unreadBadgeText(unreadCount: number): string | null {
  if (unreadCount === 0) {
    return null;
  }
  return unreadCount > MAXIMUM_SHOWN_UNREAD_COUNT
    ? `${String(MAXIMUM_SHOWN_UNREAD_COUNT)}+`
    : String(unreadCount);
}

export function notificationTitle(actorName: string | null, label: string): string {
  if (actorName == null) {
    return label;
  }
  return `${actorName} ${label.charAt(0).toLocaleLowerCase('pt-BR')}${label.slice(1)}`;
}

export function moveToColumnText(column: string): string {
  return `Mover para ${column}`;
}

export function classifiedText(column: PipelineColumn, changedCount: number): string {
  const moved = changedCount === 1 ? '1 lote movido' : `${String(changedCount)} lotes movidos`;
  return `${moved} para ${pipelineColumnLabel(column)}.`;
}

export function archivedLotText(date: string): string {
  return `Este lote está arquivado desde ${date}. Ele saiu da lista e do quadro, mas nada foi apagado.`;
}

export function archivedLineText(date: string, name: string): string {
  return name.length === 0 ? `arquivado em ${date}` : `arquivado em ${date} por ${name}`;
}

export function listingFieldLabel(field: ListingField): string {
  switch (field) {
    case ListingField.ADDRESS:
      return copy.street;
    case ListingField.APPRAISAL:
      return copy.appraisal;
    case ListingField.BATHROOMS:
      return copy.filterBathrooms;
    case ListingField.BEDROOMS:
      return copy.filterBedrooms;
    case ListingField.CITY:
      return copy.city;
    case ListingField.DESCRIPTION:
      return copy.description;
    case ListingField.FLOOR:
      return copy.floor;
    case ListingField.KIND:
      return copy.kind;
    case ListingField.NEIGHBORHOOD:
      return copy.neighborhood;
    case ListingField.PARKING:
      return copy.garage;
    case ListingField.PRICE:
      return copy.firstStagePrice;
    case ListingField.PRIVATE_AREA:
      return copy.privateAreaLabel;
    case ListingField.RECORD_NUMBER:
      return copy.recordNumberLabel;
    case ListingField.SALE_TYPE:
      return copy.saleType;
    case ListingField.STATE:
      return copy.state;
    case ListingField.TOTAL_AREA:
      return copy.totalAreaLabel;
  }
}

export function editLotTitle(identifier: string): string {
  return `Editar lote ${identifier}`;
}

export function editingSinceText(moment: string): string {
  return `Editando um lote já registrado · ${moment}`;
}

export function groupSummaryText(memberCount: number, adminName: string): string {
  const members = memberCountText(memberCount);
  return adminName.length === 0 ? members : `${members} · admin: ${adminName}`;
}

export function joinedToastText(groupName: string): string {
  return `Você entrou no ${groupName}.`;
}

export function pendingInvitationsText(count: number): string {
  const invitations = count === 1 ? '1 convite pendente' : `${String(count)} convites pendentes`;
  return `Você tem ${invitations}. Ao aceitar, terá acesso aos lotes e decisões do grupo.`;
}

export function receivedInvitationText(
  inviterName: string,
  memberCount: number,
  date: string,
): string {
  const partners = memberCount === 1 ? '1 sócio' : `${String(memberCount)} sócios`;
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
  return count === 1 ? 'Ver a foto' : `Ver as ${String(count)} fotos`;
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
  return `Convites pendentes · ${String(count)}`;
}

export function invitationSentText(date: string): string {
  return `convite enviado em ${date} · ainda não aceitou`;
}

export function bouncedInvitationText(email: string): string {
  return `O e-mail para ${email} voltou. Confira o endereço ou convide de novo.`;
}

export function cancelInvitationText(email: string): string {
  return `O convite para ${email} deixa de valer. Você pode convidar de novo depois.`;
}

export function adminLinkText(adminNames: string): string {
  const who =
    adminNames.length === 0
      ? 'à pessoa marcada como Admin no grupo'
      : `a ${adminNames} ou à pessoa marcada como Admin no grupo`;
  return `Convidar, editar grupo, remover membros e mudar premissas são ações de admin. Seu acesso aqui é de sócio: peça ${who}.`;
}

export function removeMemberText(name: string): string {
  return `${name} perde o acesso aos lotes e às decisões do grupo. O que já registrou continua no histórico.`;
}

export function moveReasonQuestion(column: PipelineColumn): string {
  return `Por que mover para ${pipelineColumnLabel(column)}?`;
}

export function movedText(title: string, column: PipelineColumn): string {
  return `${title} foi para ${pipelineColumnLabel(column)}.`;
}

export function missingInputLabel(missing: MissingInput): string {
  switch (missing.input) {
    case ScenarioInput.COST_LINE:
      return missing.label;
    case ScenarioInput.MONTHS_TO_SALE:
      return copy.monthsToSale;
    case ScenarioInput.SALE_PRICE:
      return copy.salePrice;
  }
}

export function occupancyLabel(occupancy: Occupancy): string {
  switch (occupancy) {
    case Occupancy.OCCUPIED:
      return 'Ocupado';
    case Occupancy.UNKNOWN:
      return 'Não declarado';
    case Occupancy.VACANT:
      return 'Desocupado';
  }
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

export function professionLabel(profession: Profession): string {
  switch (profession) {
    case Profession.ACCOUNTANT:
      return 'Contador';
    case Profession.ENGINEER:
      return 'Engenheiro';
    case Profession.LAWYER:
      return 'Advogado';
  }
}

export function propertyKindLabel(kind: PropertyKind): string {
  switch (kind) {
    case PropertyKind.APARTMENT:
      return 'Apartamento';
    case PropertyKind.COMMERCIAL:
      return 'Comercial';
    case PropertyKind.HOUSE:
      return 'Casa';
    case PropertyKind.LAND:
      return 'Terreno';
    case PropertyKind.OTHER:
      return 'Outro';
    case PropertyKind.PARKING_SPACE:
      return 'Vaga/box';
    case PropertyKind.RURAL:
      return 'Rural';
    case PropertyKind.UNIDENTIFIED:
      return 'Não identificado';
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

export function reviewSubjectLabel(subject: ReviewSubject): string {
  return isDealAssumption(subject) ? dealAssumptionLabel(subject) : checklistLabel(subject);
}

export function roleLabel(role: MemberRole): string {
  switch (role) {
    case MemberRole.BIDDER:
      return 'Titular do lance';
    case MemberRole.MEMBER:
      return 'Membro';
  }
}

export const termsSections: readonly TermsSection[] = [
  {
    text: 'Um caderno de análise para grupos que compram imóveis em leilão. Não é leiloeira, não dá lance, não guarda dinheiro e não substitui advogado ou contador.',
    title: 'O que o Knockdown é',
  },
  {
    text: 'Guardamos o necessário para calcular o veredito e registrar quem decidiu o quê: conta Google, dados do grupo, lotes, lances, votos e histórico.',
    title: 'Seus dados',
  },
  {
    text: 'Não vendemos dados. Não usamos seus números para treinar modelos. Não compartilhamos com terceiros fora dos prestadores de infraestrutura.',
    title: 'O que não fazemos',
  },
  {
    text: 'Ao excluir a conta, os dados pessoais saem em 30 dias. Registros de auditoria ficam anonimizados por 5 anos.',
    title: 'Retenção e exclusão',
  },
];

export const vocabularyTerms: readonly VocabularyTerm[] = [
  {
    definition:
      'Garantia de empréstimo em que o credor fica com o título do imóvel até o pagamento.',
    term: 'Alienação fiduciária',
  },
  { definition: 'Retorno mínimo sobre o custo que o grupo aceita.', term: 'Alvo' },
  { definition: 'Quanto cada sócio pode colocar no grupo até a venda.', term: 'Aporte máximo' },
  {
    definition: 'Lote que o grupo ganhou no leilão. O lance foi registrado como ganho.',
    term: 'Arrematado',
  },
  {
    definition:
      'Pessoa ou empresa cujo lance venceu. Paga a comissão do leiloeiro e as taxas do leilão.',
    term: 'Arrematante',
  },
  { definition: 'Momento em que um lance vence o lote.', term: 'Arrematação' },
  { definition: 'Valor que ninguém ainda registrou. Vira não calculado.', term: 'Ausente' },
  {
    definition: 'O Knockdown não move cards sozinho até o grupo salvar o alvo.',
    term: 'Automação pausada',
  },
  { definition: 'Valor que a avaliação do vendedor atribui ao imóvel.', term: 'Avaliação' },
  {
    definition:
      'Banco federal que vende imóveis retomados. Fonte das listas de lotes do Knockdown.',
    term: 'CAIXA',
  },
  { definition: 'Identificadores fiscais de pessoa física e de empresa.', term: 'CPF e CNPJ' },
  {
    definition: 'Dinheiro que o grupo precisa ter para pagar o lance e os custos antes de vender.',
    term: 'Caixa antes da venda',
  },
  {
    definition: 'Órgão que guarda as matrículas dos imóveis.',
    term: 'Cartório de registro de imóveis',
  },
  { definition: 'Dinheiro dado como garantia de um lance ou de uma proposta.', term: 'Caução' },
  {
    definition: 'Cada caso do lote, otimista, provável ou pessimista, com venda, prazo e custos.',
    term: 'Cenário',
  },
  {
    definition: 'De onde vem cada valor: confirmado, relato, hipótese ou ausente.',
    term: 'Classe dos números',
  },
  {
    definition: 'Taxa paga pelo arrematante ao leiloeiro, geralmente 5% do lance.',
    term: 'Comissão do leiloeiro',
  },
  {
    definition: 'Anúncios de imóveis próximos, usados para sugerir o preço de venda.',
    term: 'Comparáveis',
  },
  { definition: 'Taxa mensal do prédio.', term: 'Condomínio' },
  { definition: 'Valor com fonte citada.', term: 'Confirmado' },
  { definition: 'Taxa paga para vender o imóvel.', term: 'Corretagem' },
  { definition: 'Parte de cada sócio no grupo, em porcentagem.', term: 'Cota' },
  {
    definition: 'Lance somado aos custos estimados, como reforma, débitos e comissão.',
    term: 'Custo total',
  },
  {
    definition: 'Diferença entre o valor de avaliação e o preço, em porcentagem.',
    term: 'Desconto',
  },
  { definition: 'Retirada dos ocupantes para o comprador tomar posse.', term: 'Desocupação' },
  { definition: 'Contas pendentes do imóvel, como IPTU e condomínio.', term: 'Débitos' },
  { definition: 'Dívida com a prefeitura já inscrita para cobrança.', term: 'Dívida ativa' },
  {
    definition: 'Documento do leilão com as regras, o preço mínimo e as condições de pagamento.',
    term: 'Edital',
  },
  { definition: 'Instrumento público de transferência do imóvel.', term: 'Escritura' },
  {
    definition:
      'Fundo que pode pagar parte de um imóvel em algumas vendas. Fora do escopo por enquanto.',
    term: 'FGTS',
  },
  { definition: 'Quanto um sócio ainda precisa aportar para cobrir a sua cota.', term: 'Falta' },
  {
    definition: 'Empréstimo para pagar o imóvel. Fora do escopo por enquanto.',
    term: 'Financiamento',
  },
  {
    definition: 'Parte do imóvel que cabe a cada dono, quando há mais de um.',
    term: 'Fração ideal',
  },
  { definition: 'Membros convidados que compram um lote juntos.', term: 'Grupo de compra' },
  { definition: 'Valor que o grupo supôs, sem fonte citada.', term: 'Hipótese' },
  { definition: 'Imposto anual da prefeitura sobre imóvel urbano.', term: 'IPTU' },
  { definition: 'Imposto da prefeitura sobre a transferência do imóvel.', term: 'ITBI' },
  { definition: 'Ato legal que coloca o comprador na posse do imóvel.', term: 'Imissão na posse' },
  { definition: 'Imposto sobre o lucro da venda.', term: 'Imposto de renda sobre o ganho' },
  {
    definition: 'Número da prefeitura que identifica o imóvel no IPTU.',
    term: 'Inscrição imobiliária',
  },
  {
    definition: 'O app. Guarda o endereço do edital e quem o registrou, não o PDF.',
    term: 'Knockdown',
  },
  { definition: 'Valor oferecido no leilão para comprar o lote.', term: 'Lance' },
  {
    definition: 'Maior lance cujas necessidades de caixa cabem nos aportes máximos.',
    term: 'Lance máximo pelo bolso',
  },
  { definition: 'Menor lance aceito em uma praça do leilão.', term: 'Lance mínimo' },
  { definition: 'Profissional habilitado que conduz o leilão.', term: 'Leiloeiro' },
  { definition: 'Venda pública em que vence o maior lance acima do mínimo.', term: 'Leilão' },
  {
    definition: 'Leilão feito pelo credor com base em alienação fiduciária, sem a Justiça.',
    term: 'Leilão extrajudicial',
  },
  { definition: 'Leilão determinado pela Justiça, com regras próprias.', term: 'Leilão judicial' },
  { definition: 'Venda da CAIXA em que propostas competem.', term: 'Licitação aberta' },
  { definition: 'Imóvel à venda no leilão, com código próprio.', term: 'Lote' },
  {
    definition: 'Agregador privado de anúncios de leilão. Fora do escopo por enquanto.',
    term: 'MSB',
  },
  { definition: 'Marcador do lance na régua do negócio.', term: 'Martelo' },
  { definition: 'Registro oficial do imóvel, com os donos e os ônus.', term: 'Matrícula' },
  {
    definition: 'Valor do meio entre os preços por m² dos anúncios comparáveis.',
    term: 'Mediana do m²',
  },
  {
    definition: 'Feed do que o Knockdown fez sozinho e do que os membros registraram.',
    term: 'O que mudou',
  },
  { definition: 'Ocupação declarada do lote.', term: 'Ocupado, desocupado' },
  { definition: 'Fase do leilão. A segunda praça costuma ter preço mínimo menor.', term: 'Praça' },
  {
    definition: 'Valor que o grupo usa nos cálculos, como o alvo e o preço de venda.',
    term: 'Premissa',
  },
  {
    definition: 'Valores que o grupo usa para tudo que ninguém registrou no lote.',
    term: 'Premissas do grupo',
  },
  {
    definition: 'Valor abaixo do qual o imóvel não pode ser arrematado naquela praça.',
    term: 'Preço mínimo',
  },
  {
    definition: 'Mediana do m² vezes a área do lote, menos 10% de negociação.',
    term: 'Preço sugerido',
  },
  {
    definition: 'Lote sem tarefa crítica, com teto aprovado e voto do grupo.',
    term: 'Pronto para lance',
  },
  { definition: 'Colunas que mostram em que etapa está cada lote.', term: 'Quadro' },
  { definition: 'Obra para deixar o imóvel pronto para vender.', term: 'Reforma' },
  { definition: 'Valor que alguém disse, sem documento.', term: 'Relato' },
  {
    definition: 'Lotes que valem a pena e leilões da semana, na lista e no e-mail.',
    term: 'Resumo de hoje',
  },
  { definition: 'Lance que saiu da disputa, com o motivo registrado.', term: 'Retirado' },
  { definition: 'Lucro dividido pelo custo total.', term: 'Retorno sobre o custo' },
  { definition: 'Barra com o lance, os custos, o lucro e o martelo.', term: 'Régua do negócio' },
  {
    definition: 'Maior lance que o grupo aprovou por voto. Fica congelado até nova votação.',
    term: 'Teto aprovado',
  },
  { definition: 'Menor valor entre o teto de retorno e o teto do bolso.', term: 'Teto de lance' },
  { definition: 'Maior negócio que os aportes máximos cobrem.', term: 'Teto do bolso' },
  {
    definition: 'Sócio que se cadastra no leiloeiro e dá o lance do grupo.',
    term: 'Titular do lance',
  },
  { definition: 'Voto do grupo sobre cada lote novo.', term: 'Triagem' },
  {
    definition: 'Unidade produtiva isolada, vendida separada de uma empresa sob proteção judicial.',
    term: 'UPI',
  },
  {
    definition: 'Valor que a avaliação do vendedor atribui ao imóvel.',
    term: 'Valor de avaliação',
  },
  { definition: 'Venda da CAIXA a preço fixo, sem leilão.', term: 'Venda direta' },
  {
    definition: 'Se o lote atinge a meta do grupo no preço mínimo. Não é recomendação.',
    term: 'Veredito',
  },
  { definition: 'Visita autorizada para avaliar o prédio.', term: 'Vistoria' },
  {
    definition: 'Decisão do grupo, com a regra em vigor: todos ou maioria das cotas.',
    term: 'Voto',
  },
  { definition: 'Encargo registrado contra o imóvel.', term: 'Ônus' },
];

export const caixaHeadings = [
  'N° do imóvel',
  'UF',
  'Cidade',
  'Bairro',
  'Endereço',
  'Preço',
  'Valor de avaliação',
  'Desconto',
  'Descrição',
  'Modalidade de venda',
  'Link de acesso',
] as const;

export function onboardingStepLabel(stepNumber: number, stepCount: number, topic: string): string {
  return `Passo ${String(stepNumber)} de ${String(stepCount)} · ${topic}`;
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
  return `${String(lotCount)} lotes · ${String(worthwhileCount)} valem · ${String(belowTargetCount)} abaixo do alvo · ${String(auctionCount)} leilões nos próximos 7 dias`;
}

export function groupsSubtitleText(count: number): string {
  const groups = count === 1 ? '1 grupo' : `${String(count)} grupos`;
  return `Você está em ${groups}. O grupo atual aparece marcado, e é nele que a triagem e os lotes mostram os números.`;
}

function memberCountText(count: number): string {
  return count === 1 ? '1 membro' : `${String(count)} membros`;
}

export function groupTargetChipText(target: string): string {
  return `Alvo do grupo: ${target}`;
}

export function importedAtText(moment: string): string {
  return `importação ${moment}`;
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
  return count === 1 ? '1 dado faltando' : `${String(count)} dados faltando`;
}

export function missingLinksText(count: number): string {
  return count === 1 ? '1 link faltando' : `${String(count)} links faltando`;
}

export function answerText(isTrue: boolean | null): string {
  if (isTrue == null) {
    return copy.emptyCell;
  }
  return isTrue ? copy.answerFor : copy.answerAgainst;
}

export function suggestionSourceText(origin: string, quote: string): string {
  return `Veio do ${origin}: "${quote}"`;
}

export function filledFromReadingText(count: number, origin: string): string {
  return `Preenchemos ${String(count)} ${count === 1 ? 'campo' : 'campos'} com o que lemos no ${origin}. Confira e ajuste antes de salvar.`;
}

export function discardedCountText(count: number): string {
  return `${copy.discardedLots} (${String(count)})`;
}

export function archivedCountText(count: number): string {
  return `${copy.archivedShort} (${String(count)})`;
}

export function discardedByText(name: string, reason: string): string {
  return reason.length === 0 ? `Movido por ${name}` : `Movido por ${name}: ${reason}`;
}

export function removeSearchText(name: string): string {
  return `Tem certeza que deseja remover a busca ${name}? Ela sai de Minhas buscas em todos os aparelhos.`;
}

export function editMemberText(name: string): string {
  return `Alterar ${name}`;
}

export function changesAlertText(detail: string, identifier: string): string {
  return `Alerta: ${detail.toLowerCase()} do lote ${identifier} mudou. O veredito foi recalculado.`;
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
  return `${copy.source}: ${source}`;
}

export function pageTitle(title: string): string {
  return `${title} · ${copy.productName}`;
}

export function problemText(problem: string): string {
  return problemTexts[problem] ?? `${copy.checkThisPart} ${problem}`;
}

export function rowProblemLabel(problem: RowProblem): string {
  switch (problem) {
    case RowProblem.INVALID_STATE:
      return 'O estado não tem duas letras';
    case RowProblem.MISSING_IDENTIFIER:
      return 'Falta o número do imóvel';
  }
}

export function saleInMonthsText(salePriceText: string, monthCount: number): string {
  return `${salePriceText} em ${String(monthCount)} meses`;
}

export function saleTermsPartLabel(part: SaleTermsPart): string {
  switch (part) {
    case SaleTermsPart.AUCTIONEER:
      return 'Leiloeiro';
    case SaleTermsPart.COMMISSION_RULE:
      return 'Regra da comissão';
    case SaleTermsPart.DECLARED_DEBTS:
      return 'Dívidas declaradas';
    case SaleTermsPart.FGTS_ACCEPTANCE:
      return 'FGTS';
    case SaleTermsPart.FINANCING_ACCEPTANCE:
      return 'Financiamento';
    case SaleTermsPart.OCCUPANCY:
      return 'Ocupação';
    case SaleTermsPart.PAYMENT_RULES:
      return 'Regras de pagamento';
    case SaleTermsPart.SOURCE:
      return 'Fonte';
    case SaleTermsPart.STAGES:
      return 'Praças';
  }
}

export function saleTypeLabel(saleType: SaleType): string {
  switch (saleType) {
    case SaleType.DIRECT_SALE:
      return 'Venda direta';
    case SaleType.EXTRAJUDICIAL:
      return 'Leilão extrajudicial';
    case SaleType.ISOLATED_PRODUCTIVE_UNIT:
      return 'Unidade produtiva isolada';
    case SaleType.JUDICIAL:
      return 'Leilão judicial';
    case SaleType.OPEN_BIDDING:
      return 'Licitação aberta';
  }
}

export function settingsPartLabel(part: SettingsPart): string {
  switch (part) {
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

export function defaultPlaceholder(text: string): string {
  return `Padrão: ${text}`;
}

export function choiceSummary(labels: readonly string[]): string {
  const [first] = labels;
  if (first == null) {
    return copy.anyChoice;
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

export function scenarioCaseLabel(scenarioCase: ScenarioCase): string {
  switch (scenarioCase) {
    case ScenarioCase.LIKELY:
      return 'Provável';
    case ScenarioCase.OPTIMISTIC:
      return 'Otimista';
    case ScenarioCase.PESSIMISTIC:
      return 'Pessimista';
  }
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

export function riskLevelLabel(level: RiskLevel): string {
  switch (level) {
    case RiskLevel.HIGH:
      return 'Alto';
    case RiskLevel.LOW:
      return 'Baixo';
    case RiskLevel.MEDIUM:
      return 'Médio';
  }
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

export function debtLikelihoodLabel(likelihood: DebtLikelihood): string {
  switch (likelihood) {
    case DebtLikelihood.HIGH:
      return 'alta';
    case DebtLikelihood.LOW:
      return 'baixa';
    case DebtLikelihood.MEDIUM:
      return 'média';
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

export function comparableReachLabel(reach: ComparableReach): string {
  switch (reach) {
    case ComparableReach.BUILDING:
      return 'Mesmo condomínio';
    case ComparableReach.NEIGHBORHOOD:
      return 'Mesmo bairro';
    case ComparableReach.STREET:
      return 'Mesma rua';
  }
}

export function comparableSummaryText(
  count: number,
  median: string,
  lowest: string,
  highest: string,
): string {
  const ads = count === 1 ? '1 anúncio' : `${String(count)} anúncios`;
  return `${ads} · mediana de ${median} por m², de ${lowest} a ${highest}`;
}

export function suggestedSaleNote(discountInBasisPoints: number): string {
  return `Mediana por m² vezes a área do lote, menos ${basisPointsText(discountInBasisPoints)} de negociação sobre o preço pedido.`;
}

export function rangeText(minimum: string | null, maximum: string | null): string {
  if (minimum == null) {
    return `até ${maximum ?? ''}`;
  }
  if (maximum == null) {
    return `a partir de ${minimum}`;
  }
  return `${minimum} a ${maximum}`;
}

export function filterChipText(name: string, value: string | null): string {
  return `${name}: ${value ?? 'todos'}`;
}

export function filterCountText(count: number): string {
  return count === 0 ? copy.filters : `${copy.filters} · ${String(count)}`;
}

export function auctionSoonText(dayCount: number): string {
  return `Leilão em ${String(dayCount)} dias`;
}

export function sortText(orderLabel: string): string {
  return `${copy.sortLots}: ${orderLabel}`;
}

export function auctionWithinText(dayCount: number): string {
  return `Leilão em até ${String(dayCount)} dias`;
}

export function pipelineSummaryText(lotCount: number, columnCount: number): string {
  return `${lotCountText(lotCount)} · ${String(columnCount)} etapas · cada etapa mostra a sua regra de entrada`;
}

export function bidsSummaryText(bidCount: number, aboveCeilingCount: number): string {
  const records = bidCount === 1 ? '1 registro' : `${String(bidCount)} registros`;
  return `${records} · ${String(aboveCeilingCount)} acima do teto aprovado · o Knockdown nunca envia um lance`;
}

export function registeredText(date: string): string {
  return `Registrado em ${date}`;
}

export function lotCountText(count: number): string {
  return count === 1 ? '1 lote' : `${String(count)} lotes`;
}

export function bedroomCountText(count: number): string {
  return count === 1 ? '1 quarto' : `${String(count)} quartos`;
}

export function bathroomCountText(count: number): string {
  return count === 1 ? '1 banheiro' : `${String(count)} banheiros`;
}

export function parkingCountText(count: number): string {
  return count === 1 ? '1 vaga' : `${String(count)} vagas`;
}

export function floorWithElevatorText(floorNumber: number, hasElevator: boolean | null): string {
  const floor = floorText(floorNumber);
  if (hasElevator == null) {
    return floor;
  }
  return hasElevator ? `${floor} · com elevador` : `${floor} · sem elevador`;
}

export function lotSourceLabel(source: LotSource): string {
  switch (source) {
    case LotSource.CAIXA:
      return 'CAIXA';
    case LotSource.MANUAL:
      return 'Lote incluído à mão';
  }
}

export function countAtLeastText(count: number): string {
  return `${String(count)} ou mais`;
}

export function floorText(floorNumber: number): string {
  return floorNumber === 0 ? copy.groundFloor : `${String(floorNumber)}º andar`;
}

export function saleObjectLabel(saleObject: SaleObject): string {
  switch (saleObject) {
    case SaleObject.BARE_OWNERSHIP:
      return 'Nua-propriedade';
    case SaleObject.FULL_OWNERSHIP:
      return 'Propriedade plena';
    case SaleObject.IDEAL_FRACTION:
      return 'Parte ideal';
    case SaleObject.RIGHTS:
      return 'Direitos do devedor ou do comprador';
  }
}

export function recordFlagLabel(flag: RecordFlag): string {
  switch (flag) {
    case RecordFlag.ADVERSE_POSSESSION:
      return 'Usucapião';
    case RecordFlag.FIDUCIARY_LIEN:
      return 'Alienação fiduciária';
    case RecordFlag.FOREIRO:
      return 'Imóvel foreiro (aforamento ou terreno de marinha)';
    case RecordFlag.INALIENABILITY:
      return 'Inalienabilidade';
    case RecordFlag.LEASE:
      return 'Locação averbada';
    case RecordFlag.MORTGAGE:
      return 'Hipoteca';
    case RecordFlag.SEPARATE_PARKING:
      return 'Vaga com matrícula própria';
    case RecordFlag.SETTLEMENT_IN_KIND:
      return 'Dação em pagamento';
    case RecordFlag.UNAVAILABILITY:
      return 'Indisponibilidade';
    case RecordFlag.USUFRUCT:
      return 'Usufruto';
  }
}

export function noticeKindLabel(kind: NoticeKind): string {
  switch (kind) {
    case NoticeKind.CREDITORS_RANKING:
      return 'Cita CTN 130 e CPC 908, sem dizer quem paga o que o lance não cobrir';
    case NoticeKind.FREE_OF_LIENS:
      return 'Livre de ônus: o que o lance não cobrir é do devedor';
    case NoticeKind.OTHER_DEBTS_TO_BUYER:
      return 'Só CTN 130, e outros débitos ficam com o arrematante';
    case NoticeKind.PAID_FROM_PRICE:
      return 'IPTU e condomínio saem do lance, e a diferença fica com o arrematante';
  }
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
      return 'Lance abaixo de 50% da avaliação: risco de preço vil no leilão judicial. Na Justiça do Trabalho a regra pode ser outra.';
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

export function afterAuctionStepLabel(step: AfterAuctionStep): string {
  switch (step) {
    case AfterAuctionStep.END_LEASE:
      return 'Decidir sobre a locação';
    case AfterAuctionStep.EVICT:
      return 'Desocupar o imóvel';
    case AfterAuctionStep.PAY_BID:
      return 'Pagar o lance';
    case AfterAuctionStep.PAY_COMMISSION:
      return 'Pagar a comissão do leiloeiro';
    case AfterAuctionStep.PAY_TRANSFER_TAX:
      return 'Pagar o ITBI';
    case AfterAuctionStep.REGISTER:
      return 'Registrar no cartório';
    case AfterAuctionStep.REQUEST_TITLE:
      return 'Pedir a carta de arrematação ou assinar a escritura';
    case AfterAuctionStep.WAIT_CHALLENGE:
      return 'Esperar o prazo para alegação de vício';
  }
}

export function afterAuctionStepText(step: AfterAuctionStep): string {
  switch (step) {
    case AfterAuctionStep.END_LEASE:
      return 'Para encerrar a locação, avise o inquilino em até 90 dias do registro. Ele tem 90 dias para sair, e o aluguel continua até lá.';
    case AfterAuctionStep.EVICT:
      return 'No leilão judicial, peça a imissão na posse no mesmo processo. No extrajudicial, a ação de imissão na posse prevê liminar com 60 dias para sair.';
    case AfterAuctionStep.PAY_BID:
      return 'Em geral em 24 horas, pela guia do edital. Confira o valor e o favorecido antes de pagar.';
    case AfterAuctionStep.PAY_COMMISSION:
      return 'Em geral 5% do lance. Pague só na conta que o edital ou o site do leiloeiro indica.';
    case AfterAuctionStep.PAY_TRANSFER_TAX:
      return 'O cartório só registra com o ITBI pago. Em leilão a base costuma ser o valor da arrematação. Confirme com a prefeitura.';
    case AfterAuctionStep.REGISTER:
      return 'Leve o título e o ITBI pago ao cartório de registro de imóveis.';
    case AfterAuctionStep.REQUEST_TITLE:
      return 'No leilão judicial, peça ao juiz a carta de arrematação e o mandado de imissão na posse. Nas outras vendas, assine a escritura ou o contrato.';
    case AfterAuctionStep.WAIT_CHALLENGE:
      return 'No leilão judicial, o executado tem 10 dias úteis para alegar vício, como preço vil ou falta de intimação.';
  }
}

export function resaleDocumentLabel(document: ResaleDocument): string {
  switch (document) {
    case ResaleDocument.CONDOMINIUM_CERTIFICATE:
      return 'Declaração de quitação do condomínio';
    case ResaleDocument.COURT_CERTIFICATES:
      return 'Certidões cíveis, trabalhistas, federais e criminais dos vendedores, que podem levar de 2 a 5 dias';
    case ResaleDocument.MUNICIPAL_TAX_CERTIFICATE:
      return 'Certidão negativa de IPTU';
    case ResaleDocument.PERSONAL_DOCUMENTS:
      return 'Documentos dos vendedores e a certidão de nascimento ou de casamento';
    case ResaleDocument.PROPERTY_RECORD:
      return 'Matrícula atualizada, sem ônus nem gravame';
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

export function taskText(task: Task): string {
  const subject = taskSubjectLabel(task);
  return subject.length === 0 ? taskLabel(task.kind) : `${taskLabel(task.kind)}: ${subject}`;
}

export function timingLabel(timing: CostTiming): string {
  switch (timing) {
    case CostTiming.AT_SALE:
      return 'Na venda';
    case CostTiming.BEFORE_SALE:
      return 'Antes da venda';
  }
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

function dealAssumptionLabel(assumption: DealAssumption): string {
  switch (assumption) {
    case DealAssumption.DEBT_PAYER:
      return 'Quem paga as dívidas registradas';
    case DealAssumption.INCOME_TAX_RATE:
      return 'Alíquota de IR sobre o ganho';
    case DealAssumption.PURCHASE_STRUCTURE:
      return 'Estrutura de compra do grupo';
    case DealAssumption.RENOVATION_COST:
      return 'Custo da reforma e estado da construção';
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

export type AttachmentPatterns = {
  canceled: RegExp;
  mentioned: RegExp;
};

export type RecordFlagPattern = {
  flag: RecordFlag;
  pattern: RegExp;
};

export type TermsSection = {
  text: string;
  title: string;
};

export type VocabularyTerm = {
  definition: string;
  term: string;
};
