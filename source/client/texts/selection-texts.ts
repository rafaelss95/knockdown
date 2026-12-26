import type { FunnelColumn } from '#source/domain/funnel';
import { countedText } from '#source/client/texts/counted-text';
import { funnelColumnLabel } from '#source/client/texts/group-labels';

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

type BatchCounts = { changedCount: number; keptCount: number };

type BatchWords = { allKept: CountedWords; changed: CountedWords; kept: CountedWords };

type CountedWords = { many: string; one: string };
