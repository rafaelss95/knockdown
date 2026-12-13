import { countedText, groupedNumber } from '#source/client/texts/counted-text';
import {
  MAXIMUM_LIST_LENGTH,
  NumberKind,
  numberLimits,
  TextKind,
  textLimits,
} from '#source/domain/field-limits';
import { IMPORT_FILE_RETENTION_DAY_COUNT } from '#source/domain/import-file';
import { GROUND_FLOOR_NUMBER, MAXIMUM_FLOOR_NUMBER } from '#source/domain/lot';
import { MAXIMUM_SELECTED_COUNT } from '#source/domain/lot-selection';
import { TRIAGE_WINDOW_DAY_COUNT } from '#source/domain/pilot-metrics';
import { POSTAL_CODE_LENGTH } from '#source/domain/place';

const SQUARE_DECIMETERS_PER_SQUARE_METER = 100;
const BASIS_POINTS_PER_PERCENT = 100;
const MAXIMUM_SHOWN_UNREAD_COUNT = 9;
export const copy = {
  account: {
    accessIdentity: 'identidade do Cloudflare Access',
    deleteAccount: 'Excluir conta',
    email: 'E-mail',
    emailPlaceholder: 'nome@exemplo.com',
    name: 'Nome',
    nameHint: `Aparece para os sócios nos votos, nos lances e na lista de membros. Até ${groupedNumber(textLimits[TextKind.NAME].maximumLength)} caracteres.`,
    nameSaved: 'Nome atualizado.',
    restartOnboarding: 'Reiniciar onboarding',
    sessionExpiredHelp: 'Entre de novo para continuar de onde parou.',
    sessionExpiredTitle: 'Sua sessão expirou',
    signInHelp:
      'Entre com a sua conta do Google para usar o Knockdown. Se esta página continuar aparecendo, o login deste endereço ainda não foi configurado.',
    signInTitle: 'Entrar',
    signInWithGoogle: 'Entrar com Google',
    signOut: 'Sair',
    yourName: 'Seu nome',
  },
  action: {
    archive: 'Arquivar',
    cancel: 'Cancelar',
    chooseOption: 'Selecione',
    clearAll: 'Limpar tudo',
    clearSelection: 'Desmarcar',
    close: 'Fechar',
    confirm: 'Confirmar',
    continueStep: 'Continuar',
    downloadFile: 'Baixar arquivo',
    edit: 'Editar',
    move: 'Mover',
    moveTo: 'Mover para',
    remove: 'Remover',
    restore: 'Desarquivar',
    save: 'Salvar',
    select: 'Selecionar',
    tryAgain: 'Tentar de novo',
    undo: 'Desfazer',
    wait: 'Aguarde terminar o que está em andamento',
  },
  app: {
    failedHelp:
      'Seus lances e os dados do grupo estão salvos. Nada foi alterado no lote. Se o problema continuar, tente de novo ou volte para a lista de lotes.',
    failedTitle: 'Algo deu errado do nosso lado',
    loading: 'Carregando…',
    missingPageHelp:
      'O endereço pode estar errado ou a página foi movida. Seus lotes, lances e dados do grupo continuam salvos.',
    missingPageTitle: 'Esta página não existe',
    navigation: 'Navegação',
    offlineText: 'Sem conexão. Mostrando os últimos dados salvos.',
    productName: 'knockdown',
    skipLink: 'Pular para o conteúdo',
  },
  bid: {
    aboveCeiling: 'Este lance está acima do teto do grupo.',
    aboveCeilingTitle: 'Lances acima do teto do grupo',
    actions: 'Ações',
    amount: 'Lance',
    applyToScenario: 'Usar este lance no cenário',
    bidder: 'Titular do lance',
    bidderPending: 'Ainda sem titular',
    cancel: 'Voltar sem registrar',
    confirm: 'Registrar lance feito',
    deposit: 'Caução',
    edit: 'Editar lance',
    empty: 'Nenhum lance registrado ainda.',
    highest: 'Maior lance',
    howNever:
      'O Knockdown não envia, não paga e não dá lance: quem registra no site do leiloeiro é o titular do lance.',
    howOutbid:
      '"Superado" é relatado por um sócio com hora e autor. Não há monitoramento do site do leiloeiro.',
    howSnapshot:
      'Cada lance guarda o cenário e o teto aprovado do momento em que foi registrado, o histórico não muda depois.',
    howTitle: 'Como isto funciona',
    limit: 'Lance limite',
    lotTitle: 'Lances deste lote',
    paymentMethod: 'Forma de pagamento',
    planned: 'Lance planejado',
    progressStatus: 'Status',
    record: 'Registrar lance',
    register: 'Registrar lance',
    remove: 'Remover lance',
    removeText:
      'Tem certeza que deseja remover este lance? A remoção fica registrada no histórico do lote, com autor e data.',
    title: 'Meus lances',
    updated: 'Lance atualizado.',
    usedInScenario: 'Lance planejado do cenário atualizado.',
  },
  common: {
    amount: 'Valor',
    author: 'Registrado por',
    automaticAuthor: 'Knockdown',
    blankChoice: 'Não informado',
    changedParts: 'Mudou',
    changesSaved: 'Alterações salvas.',
    checkThisPart: 'Confira esta parte do formulário:',
    checkedAgain: 'Conferido de novo, nada mudou',
    description: 'Descrição',
    discardText:
      'Tem certeza que deseja descartar o que preencheu? O formulário fecha e os dados digitados se perdem.',
    discardTitle: 'Descartar alterações',
    documentLinkHint: 'Cole o endereço do arquivo ou da página do documento.',
    documents: 'Documentos',
    emptyActivity: 'Nada aconteceu sozinho ainda.',
    emptyCell: '-',
    exampleShort: 'Valores ilustrativos.',
    factSaved: 'Dado salvo.',
    fieldHistory: 'Todas as versões deste valor',
    history: 'Histórico',
    label: 'Nome',
    moneyHint: 'Apenas números. Ex.: 1.234,56',
    moneySuffix: '(R$)',
    note: 'Observação',
    notesPrefix: 'Obs.:',
    perSquareMeter: '/m²',
    pricePerSquareMeter: 'Preço do m² (R$)',
    rate: 'Taxa',
    reason: 'Motivo',
    referenceDate: 'Data da consulta',
    referenceDateHint: 'O dia em que os valores foram consultados.',
    result: 'Resultado',
    status: 'Status',
    value: 'Valor',
  },
  funnel: {
    cardsMoved: 'Cards movidos',
    columnRules: 'Regras por coluna',
    discardedAutomatically: 'Automático',
    discardedEmpty: 'Nenhum lote descartado',
    discardedEmptyText:
      'Os lotes descartados na triagem aparecem aqui. Daqui, você pode trazer qualquer um de volta.',
    discardedLots: 'Descartados',
    heldNote:
      'Os movimentos automáticos deste card estão parados até um membro avançá-lo ou retomá-los.',
    laneAnalysis: 'Em análise',
    laneAnalysisNote: 'Passou na triagem e está em análise ou diligência',
    laneBid: 'Lance',
    laneBidNote: 'Lance feito ou lote arrematado',
    laneReady: 'Pronto para lance',
    laneTriage: 'A triar',
    lotMoved: 'Lote movido.',
    medianDecision: 'Tempo mediano da importação à decisão da triagem',
    move: 'Mover',
    paused:
      'Automação pausada desde a última importação: o grupo ainda não salvou o alvo, então nenhum card se move sozinho. Os votos de triagem continuam valendo.',
    pausedRule: 'O Knockdown não move cards sozinho até o grupo salvar o alvo.',
    pausedText:
      'O Knockdown não move cards sozinho até o grupo salvar o alvo, e a triagem por voto continua valendo',
    pausedTitle: 'Automação pausada',
    pilotMetrics: 'Métricas do piloto',
    quickTriage: `Lotes triados em até ${countedText(TRIAGE_WINDOW_DAY_COUNT, 'dia', 'dias')} depois da importação`,
    reasonHint: 'Obrigatório quando o lote volta uma etapa ou é descartado.',
    resumeMoves: 'Retomar os movimentos automáticos',
    rulesAndAutomation: 'Regras e automação',
    rulesSaved: 'Regras salvas.',
    stage: 'Etapa',
    title: 'Funil',
    weeklyTriage: 'Lotes triados por semana, pela segunda-feira que abre a semana',
  },
  group: {
    adminRule: 'só o admin edita o grupo, convida e remove membros e muda as regras de decisão',
    create: 'Criar grupo',
    createHelp: 'Depois de salvar, configure as premissas e convide os sócios.',
    createShort: 'Criar grupo',
    created: 'Grupo criado com sucesso.',
    currentTag: 'Atual',
    edit: 'Editar grupo',
    editNote: 'Convites, sócios e premissas são gerenciados nas respectivas seções.',
    empty: 'Crie um grupo para acompanhar lotes com seus sócios.',
    firstGroupText:
      'Um grupo reúne sócios que dividem a compra. Você entra num grupo por convite enviado por um sócio, para o seu e-mail. Não há página pública.',
    firstGroupTitle: 'Você ainda não está em nenhum grupo',
    name: 'Nome do grupo',
    nameHint: 'O nome aparece no seletor de grupos, nos convites e no e-mail do convite.',
    nameLabel: 'Nome',
    namePlaceholder: 'Ex.: Grupo Exemplo',
    open: 'Ver detalhes',
    renamed: 'Grupo renomeado.',
    seeAll: 'Ver todos',
    target: 'Alvo do grupo',
    title: 'Meus grupos',
    value: 'Valor do grupo',
  },
  import: {
    changesChanged: 'alterados',
    changesDelisted: 'fora da lista',
    changesNew: 'novos',
    changesRejected: 'recusado',
    dropHere: 'Soltar aqui',
    expectedFormat: 'Ver o formato esperado',
    file: 'Arquivo da lista da CAIXA (.csv)',
    fileLine: 'Linha',
    foreignListHelp:
      'O Knockdown procura uma linha de cabeçalho com estas colunas, em qualquer ordem:',
    foreignListTitle: 'Este arquivo não é uma lista da CAIXA',
    help: 'Baixe a lista de um estado no site da CAIXA e envie o arquivo aqui. Sozinho, o Knockdown só confere todo dia se a CAIXA libera o download dos estados da busca salva, sem importar a lista.',
    lastRun: 'Última execução',
    listAvailable: 'A lista pode ser baixada sem upload',
    listDownload: 'Download diário da lista da CAIXA',
    listRefused: 'A CAIXA recusou o download. Continue enviando o arquivo manualmente',
    lotsChanged: 'Alterados',
    lotsChecked: 'Lotes conferidos',
    lotsCreated: 'Novos',
    lotsDelisted: 'Saíram da lista',
    lotsSkipped: 'Fora da busca salva',
    lotsUnchanged: 'Sem mudança',
    manual: 'Importar manualmente',
    manualEntry: 'Registrar manualmente',
    manualNote:
      'A importação é sempre pelo envio do arquivo: mesmo quando a CAIXA libera o download, o Knockdown não importa a lista sozinho.',
    progress: 'Enviando a lista em partes',
    rejectedRows: 'Linhas não lidas',
    rejectedRowsHelp:
      'O Knockdown nunca adivinha uma linha que não consegue ler. Corrija a linha no arquivo e importe de novo, ou adicione o lote à mão.',
    result: 'Resultado da importação',
    runChanged: 'Alterados',
    runDelisted: 'Fora',
    runFile: 'Arquivo',
    runFileNote: `Os arquivos enviados ficam guardados por ${countedText(IMPORT_FILE_RETENTION_DAY_COUNT, 'dia', 'dias')}.`,
    runHistory: 'Execuções',
    runNew: 'Novos',
    runNotes: 'Observações',
    runRejected: 'Rejeitados',
    runWhen: 'Quando',
    sendCsv: 'Enviar a lista da CAIXA (.csv)',
    sendCsvNote: 'por estado · o arquivo que você baixou',
    start: 'Importar',
    stoppedHelp:
      'As partes já enviadas foram salvas. Envie o mesmo arquivo de novo para terminar. Os lotes que já estão no Knockdown não se repetem.',
    stoppedTitle: 'A importação parou no meio',
    title: 'Importações',
  },
  lot: {
    actions: 'Ações',
    activity: 'Tudo o que foi registrado neste lote',
    add: 'Registrar lote',
    addHelp:
      'Use quando o lote não vem da lista da CAIXA. Um lote sem link da fonte fica com a tarefa de adicionar o link até alguém informar a fonte.',
    added: 'Lote registrado.',
    appraisal: 'Avaliação',
    appraisalDate: 'Data do laudo de avaliação (leilão judicial)',
    appraisalShare: 'Preço de venda estimado (% da avaliação)',
    archivedBadge: 'Arquivado',
    chooseFirst: 'Selecione ao menos um lote',
    description: 'Descrição',
    edit: 'Editar lote',
    editLinks: 'Editar links',
    editNote:
      'Alterações ficam registradas com autor e data, e o veredito é recalculado. O que veio da importação aparece bloqueado.',
    empty: 'Ainda não há lotes. Importe a lista da CAIXA de um estado ou adicione um lote à mão.',
    facts: 'Dados do lote e suas evidências',
    goTo: 'Ir para lotes',
    link: 'Link',
    linkHint:
      'Cole o link da página do lote. Lemos o anúncio e preenchemos o formulário para você conferir.',
    linkPending: 'falta o link',
    linksSaved: 'Links salvos.',
    loadingMore: 'Carregando mais lotes…',
    locationPending: 'Localização pendente',
    lockedByImport: 'Veio da importação da CAIXA e fica bloqueado.',
    mixedChoice: 'A seleção mistura lotes ativos e arquivados',
    name: 'Lote',
    notes: 'Obs.',
    openOriginal: 'Abrir no site original',
    pricePending: 'Preço pendente',
    salePrice: 'Preço de venda',
    selectShown: 'Selecionar todos os lotes mostrados',
    source: 'Fonte',
    sourceLink: 'Link da fonte',
    sourcePending: 'Fonte pendente',
    summary: 'Resumo do imóvel',
    tabCheck: 'Conferir',
    tabDecide: 'Decidir',
    title: 'Lotes',
    updated: 'Lote atualizado.',
  },
  notification: {
    digestsEmailed: 'Resumos enviados por e-mail',
    empty: 'Nada novo nos seus grupos.',
    loadingMore: 'Carregando mais notificações…',
    markAllRead: 'Marcar todas como lidas',
    markRead: 'Marcar como lida',
    markUnread: 'Marcar como não lida',
    title: 'Notificações',
  },
  terms: {
    contact: 'privacidade@knockdown.com.br',
    contactTitle: 'Contato',
    title: 'Termos e privacidade',
  },
  theme: { dark: 'Escuro', device: 'Dispositivo', light: 'Claro', title: 'Tema' },
  view: { cards: 'Cards', label: 'Alternar visualização', table: 'Tabela' },
  vocabulary: {
    empty: 'Nenhum termo com esse nome.',
    search: 'Buscar termo',
    subtitle: 'Termos usados no Knockdown, em ordem alfabética',
    title: 'Vocabulário',
  },
} as const;

export const problemTexts: Readonly<Record<string, string>> = {
  'acceptance-without-source': 'Diga de onde vem a resposta sobre financiamento ou FGTS.',
  'account-last-admin':
    'Antes de excluir a conta, torne outra pessoa admin nos grupos em que você é o único admin.',
  'admin-only': 'Só o admin do grupo pode fazer isso.',
  'already-invited': 'Essa pessoa já tem um convite pendente para este grupo.',
  'already-member': 'Essa pessoa já é membro do grupo.',
  amount: 'Um valor está negativo, passa do limite ou não é um número válido.',
  answered: 'Este convite já foi respondido ou cancelado.',
  'appraisal-date': 'Digite uma data válida para o laudo.',
  archived: 'Este lote está arquivado. Desarquive antes de mudar a etapa.',
  area: `Digite uma área de até ${groupedNumber(numberLimits[NumberKind.AREA].maximum / SQUARE_DECIMETERS_PER_SQUARE_METER)} m².`,
  'attachment-count': 'Digite a quantidade de penhoras como um número inteiro.',
  bid: 'Digite o valor do lance e escolha o status.',
  'bid-confirmation':
    'Confirme o lance feito antes de registrá-lo. Confira o teto e o lucro com esse valor.',
  'bid-deposit': 'A caução precisa ser um valor de zero ou mais.',
  'bid-owner': 'Só quem registrou este lance pode desfazê-lo.',
  'bid-progress-status': 'Escolha um status que combine com este lance.',
  'bid-stage': 'Escolha uma praça válida.',
  'ceiling-missing': 'Ainda não há teto para votar. Complete o cenário e as premissas do lote.',
  checklist: 'Escolha um item do checklist e o status dele.',
  'checklist-item': 'Esse item do checklist não vale para a modalidade de venda deste lote.',
  city: 'Digite a cidade.',
  'city-price': `Cada cidade precisa de nome, UF com ${countedText(textLimits[TextKind.STATE].maximumLength, 'letra', 'letras')} e um valor de zero ou mais por m².`,
  'class-without-value': 'Digite o valor ou marque que ele está faltando.',
  'code-length': `Cada número de registro pode ter até ${groupedNumber(textLimits[TextKind.CODE].maximumLength)} caracteres.`,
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
  count: `Digite um número inteiro de ${groupedNumber(numberLimits[NumberKind.COUNT].minimum)} a ${groupedNumber(numberLimits[NumberKind.COUNT].maximum)}.`,
  'cross-origin': 'Pedidos de outro site não podem alterar dados.',
  date: 'Digite uma data válida.',
  debt: 'Escolha o tipo da dívida, o status e quem paga.',
  'debt-amounts':
    'Digite o valor principal, a multa e os juros. Nenhum pode ser negativo, e o total precisa ser maior que zero.',
  'debt-source': 'Diga onde a dívida foi encontrada.',
  'debt-year': 'Digite um ano válido para a dívida.',
  'description-length': `Cada texto pode ter até ${groupedNumber(textLimits[TextKind.DESCRIPTION].maximumLength)} caracteres.`,
  'display-name': `Digite um nome com até ${groupedNumber(textLimits[TextKind.NAME].maximumLength)} caracteres.`,
  duplicate: 'Este lote já está no grupo.',
  email: 'Digite um e-mail válido.',
  failed:
    'O Knockdown encontrou um erro e parou. Tente de novo e, se falhar outra vez, os logs do Worker no painel da Cloudflare mostram a causa.',
  field: 'Escolha o dado a registrar e como ele é conhecido.',
  file: 'Escolha o arquivo da lista da CAIXA para importar.',
  floor: `Digite um andar de ${groupedNumber(GROUND_FLOOR_NUMBER)} a ${groupedNumber(MAXIMUM_FLOOR_NUMBER)}.`,
  'group-name': `Digite um nome com até ${groupedNumber(textLimits[TextKind.NAME].maximumLength)} caracteres.`,
  'group-role': 'Escolha admin ou sócio.',
  'invitation-failed':
    'Não foi possível enviar o convite. Confira o endereço de e-mail e tente de novo. Nenhum convite foi enviado.',
  'itemized-kind': 'A linha a detalhar não pode ser marcada como parte dela mesma.',
  label: 'Digite um nome para a linha de custo.',
  'last-admin': 'O grupo precisa de pelo menos um admin.',
  'line-length': `Cada campo de uma linha pode ter até ${groupedNumber(textLimits[TextKind.LINE].maximumLength)} caracteres.`,
  link: 'Cole um link público que comece com http:// ou https://.',
  'link-length': `Cada link pode ter até ${groupedNumber(textLimits[TextKind.LINK].maximumLength)} caracteres.`,
  'link-missing': 'Cole o link do lote ou escolha Registrar manualmente.',
  'link-unread':
    'Ainda não há dados lidos deste link. Cole o texto do anúncio ou escolha Registrar manualmente.',
  'list-length': `Envie até ${groupedNumber(MAXIMUM_LIST_LENGTH)} itens de cada vez.`,
  'list-part':
    'O navegador enviou uma parte da lista que o Knockdown não entendeu. Recarregue a página e envie o arquivo de novo.',
  'list-report':
    'O navegador enviou o resumo da importação num formato que o Knockdown não entendeu. Recarregue a página e envie o arquivo de novo.',
  locked: 'Este dado veio da importação e não pode ser editado aqui.',
  member: 'Escolha um membro deste negócio e digite um aporte válido.',
  missing: 'Esta página não existe ou é de outro grupo.',
  'months-to-sale': 'Digite os meses até a venda como um número inteiro de zero ou mais.',
  name: 'Digite um nome.',
  'name-length': `Cada nome pode ter até ${groupedNumber(textLimits[TextKind.NAME].maximumLength)} caracteres.`,
  'outdated-page': 'Esta página está desatualizada em relação ao servidor. Recarregue a página.',
  'page-length': `O texto colado pode ter até ${groupedNumber(textLimits[TextKind.PAGE].maximumLength)} caracteres.`,
  percentage: `Digite um percentual de ${groupedNumber(numberLimits[NumberKind.PERCENTAGE].minimum / BASIS_POINTS_PER_PERCENT)}% a ${groupedNumber(numberLimits[NumberKind.PERCENTAGE].maximum / BASIS_POINTS_PER_PERCENT)}%.`,
  person: 'Essa pessoa não é membro deste grupo.',
  'postal-code': `Digite um CEP com ${countedText(POSTAL_CODE_LENGTH, 'número', 'números')}.`,
  profession: 'Escolha a profissão de quem revisou.',
  'professional-name': 'Digite o nome do profissional.',
  'reason-required': 'Diga por que o card volta ou sai do funil.',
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
  selection: `Escolha até ${String(MAXIMUM_SELECTED_COUNT)} lotes de cada vez, todos deste grupo e sem repetir.`,
  'share-mode': 'Escolha como dividir as cotas.',
  'signed-out': 'A sua sessão terminou. Entre de novo para continuar.',
  source: 'Um custo confirmado precisa da fonte.',
  'stage-date': 'Digite uma data válida para cada praça.',
  'stage-order': 'Coloque as praças em ordem de data.',
  'stage-price': 'O lance mínimo de uma praça não pode ser negativo.',
  'stage-time': 'Digite um horário válido para cada praça.',
  state: `Digite o estado com ${countedText(textLimits[TextKind.STATE].maximumLength, 'letra', 'letras')}. Ex.: SE`,
  subjects: 'Escolha só assuntos que esta profissão cobre neste lote.',
  'target-profit': 'Digite o lucro desejado como um valor.',
  time: 'Digite um horário válido. Ex.: 10:00',
  undo: 'Este card não tem movimento automático para desfazer.',
  'unexpected-answer':
    'O servidor respondeu num formato que esta página não conhece. Recarregue a página.',
  'value-kind': 'Esse tipo de valor não serve para este dado.',
  'value-out-of-range': 'Esse valor está fora do intervalo que este dado aceita.',
  'value-without-class': 'Escolha como o valor é conhecido.',
  vote: 'Escolha o que está votando e o seu voto.',
  year: `Digite um ano de ${String(numberLimits[NumberKind.YEAR].minimum)} a ${String(numberLimits[NumberKind.YEAR].maximum)}.`,
};

export function notificationsLabel(unreadCount: number): string {
  if (unreadCount === 0) {
    return copy.notification.title;
  }
  if (unreadCount > MAXIMUM_SHOWN_UNREAD_COUNT) {
    return `${copy.notification.title}, mais de ${String(MAXIMUM_SHOWN_UNREAD_COUNT)} novas`;
  }
  return `${copy.notification.title}, ${countedText(unreadCount, 'nova', 'novas')}`;
}

export function unreadBadgeText(unreadCount: number): string | null {
  if (unreadCount === 0) {
    return null;
  }
  return unreadCount > MAXIMUM_SHOWN_UNREAD_COUNT
    ? `${String(MAXIMUM_SHOWN_UNREAD_COUNT)}+`
    : String(unreadCount);
}

export function pageTitle(title: string): string {
  return `${title} · ${copy.app.productName}`;
}

export function problemText(problem: string): string {
  return problemTexts[problem] ?? `${copy.common.checkThisPart} ${problem}`;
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
