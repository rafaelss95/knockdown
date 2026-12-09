export const copy = {
  bids: "Meus lances",
  board: "Quadro",
  groups: "Grupos",
  import: "Importar",
  lots: "Lotes",
  members: "Membros",
  missingPageHelp: "Esta página não existe ou é de outro grupo.",
  missingPageTitle: "Não encontrado",
  openGroups: "Abrir seus grupos",
  productName: "Knockdown",
  skipLink: "Pular para o conteúdo",
  theme: "Tema",
};

export function pageTitle(title: string): string {
  return `${title} · ${copy.productName}`;
}
