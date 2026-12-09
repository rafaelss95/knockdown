export const copy = {
  bids: "Meus lances",
  board: "Quadro",
  checkThisPart: "Confira esta parte do formulário:",
  createGroup: "Criar o grupo",
  emptyGroups: "Crie um grupo para acompanhar lotes com seus sócios.",
  failedHelp:
    "O Knockdown encontrou um erro e parou. Tente de novo e, se falhar outra vez, os logs do Worker no painel da Cloudflare mostram a causa.",
  failedTitle: "Este pedido não terminou",
  groupName: "Nome do grupo",
  groups: "Grupos",
  import: "Importar",
  loading: "Carregando…",
  lots: "Lotes",
  members: "Membros",
  missingPageHelp: "Esta página não existe ou é de outro grupo.",
  missingPageTitle: "Não encontrado",
  openGroups: "Abrir seus grupos",
  productName: "Knockdown",
  skipLink: "Pular para o conteúdo",
  theme: "Tema",
  tryAgain: "Tentar de novo",
};

const problemTexts: Readonly<Record<string, string>> = {
  "acceptance-without-source": "Diga de onde vem a resposta sobre financiamento ou FGTS.",
  amount: "Um valor está negativo ou não é um número válido.",
  bid: "Digite o valor do lance e escolha a situação.",
  "bid-confirmation":
    "Confirme o lance dado antes de registrá-lo. Confira o teto e o lucro com esse valor.",
  "bid-deposit": "A caução precisa ser um valor de zero ou mais.",
  "bid-owner": "Só quem registrou este lance pode desfazê-lo.",
  "bid-stage": "Escolha uma praça válida.",
  checklist: "Escolha um item do checklist e a situação dele.",
  "checklist-item": "Esse item do checklist não vale para a modalidade de venda deste lote.",
  "class-without-value": "Digite o valor ou marque que ele está faltando.",
  column: "Escolha a coluna para onde o card vai.",
  "confirmation-without-source": "Um valor confirmado precisa da fonte.",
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

export function pageTitle(title: string): string {
  return `${title} · ${copy.productName}`;
}

export function problemText(problem: string): string {
  return problemTexts[problem] ?? `${copy.checkThisPart} ${problem}`;
}
