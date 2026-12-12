import { isMarkupFile } from '#source/checks/file-kinds';

const fieldPattern = /<(?:input|select|textarea)\b[^>]*>/giu;
const labelPattern = /<label\b([^>]*)>[\s\S]*?<\/label\s*>/giu;
const labelFreeInputTypes = new Set(['button', 'hidden', 'image', 'reset', 'submit']);

export function labelProblems(filePath: string, text: string): readonly string[] {
  if (!isMarkupFile(filePath)) {
    return [];
  }
  const labeledIds = new Set<string>();
  const labelRanges: LabelRange[] = [];
  for (const match of text.matchAll(labelPattern)) {
    const [label, attributes = ''] = match;
    const target = attributeValue(attributes, 'for');
    if (target != null) {
      labeledIds.add(target);
    }
    labelRanges.push({ end: match.index + label.length, start: match.index });
  }
  const problems: string[] = [];
  for (const match of text.matchAll(fieldPattern)) {
    const [field] = match;
    if (isLabeled(field, match.index, labeledIds, labelRanges)) {
      continue;
    }
    problems.push(`${filePath} has a form field without a label: ${field}`);
  }
  return problems;
}

function isLabeled(
  field: string,
  position: number,
  labeledIds: ReadonlySet<string>,
  labelRanges: readonly LabelRange[],
): boolean {
  const type = attributeValue(field, 'type');
  if (type != null && labelFreeInputTypes.has(type)) {
    return true;
  }
  if (attributeValue(field, 'aria-label') != null) {
    return true;
  }
  if (attributeValue(field, 'aria-labelledby') != null) {
    return true;
  }
  const id = attributeValue(field, 'id');
  if (id != null && labeledIds.has(id)) {
    return true;
  }
  return labelRanges.some((range) => range.start < position && position < range.end);
}

function attributeValue(tag: string, name: string): string | null {
  const pattern = new RegExp(`\\s${name}="([^"]*)"`, 'u');
  const [, value] = pattern.exec(` ${tag}`) ?? [];
  return value ?? null;
}

type LabelRange = { readonly end: number; readonly start: number };
