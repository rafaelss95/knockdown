import { countedText, groupedNumber } from '@rafaelss95/toolkit/counted-text';
import { problemTexts } from '#source/client/texts/problem-texts';
import { TextKind, textLimits } from '#source/domain/field-limits';
import { IMPORT_FILE_RETENTION_DAY_COUNT } from '#source/domain/import-file';
import { TRIAGE_WINDOW_DAY_COUNT } from '#source/domain/pilot-metrics';

const MAXIMUM_SHOWN_UNREAD_COUNT = 9;
export const copy = {
  access: {
    refusedHelp:
      'Este e-mail não está na lista de acesso do Knockdown. Peça a quem administra o acesso para adicionar o seu e-mail, ou saia e entre com outra conta do Google.',
    refusedTitle: 'Seu e-mail ainda não tem acesso',
    title: 'Acesso ao sistema',
  },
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
    firstTitle: 'Knockdown',
    home: 'Início',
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
    created: 'Grupo criado com sucesso.',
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

export function notificationsLabel(unreadCount: number): string {
  if (unreadCount === 0) {
    return copy.notification.title;
  } else if (unreadCount > MAXIMUM_SHOWN_UNREAD_COUNT) {
    return `${copy.notification.title}, mais de ${countedText(MAXIMUM_SHOWN_UNREAD_COUNT, 'nova', 'novas')}`;
  }
  return `${copy.notification.title}, ${countedText(unreadCount, 'nova', 'novas')}`;
}

export function unreadBadgeText(unreadCount: number): string | null {
  if (unreadCount === 0) {
    return null;
  } else if (unreadCount > MAXIMUM_SHOWN_UNREAD_COUNT) {
    return `${groupedNumber(MAXIMUM_SHOWN_UNREAD_COUNT)}+`;
  }
  return groupedNumber(unreadCount);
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
