const groupedNumbers = new Intl.NumberFormat('pt-BR');

export function countedText(count: number, one: string, many: string): string {
  return `${groupedNumber(count)} ${countForm(count, one, many)}`;
}

export function countForm(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

export function groupedNumber(count: number): string {
  return groupedNumbers.format(count);
}
