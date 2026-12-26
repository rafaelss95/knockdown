const EXTERNAL_ADDRESS_PATTERN = /^(?:https?:\/\/|mailto:|tel:)/u;
const FIELD_PATTERN = /<(?:input|select|textarea)\b[^>]*>/giu;
const HREF_PATTERN = /<a\b[^>]*?\shref="(?<href>[^"]*)"/giu;
const ID_PATTERN = /(?<![\w-])id="(?<name>[^"]+)"/gu;
const INLINE_STYLE_PATTERN = /\sstyle="/u;
const LABEL_PATTERN = /<label\b(?<attributes>[^>]*)>[\s\S]*?<\/label\s*>/giu;
const REFERENCE_PATTERN =
  /\b(?:aria-controls|aria-describedby|aria-errormessage|aria-labelledby|for)="(?<names>[^"]*)"/gu;
const SKIP_LINK_TARGET = 'content';
const SPACE_PATTERN = /\s+/u;
const STATE_CLASS_PATTERN = /\bclass="(?:[^"]*\s)?(?:has|is)-[^"]*"/u;
const SVG_REFERENCE_PATTERN = /(?:url\(#|href="#)(?<name>[A-Za-z_][\w-]*)/gu;
const labelFreeInputTypes = new Set(['button', 'hidden', 'image', 'reset', 'submit']);

export function renderedMarkupProblems(markup: string): ReadonlyArray<string> {
  return [
    INLINE_STYLE_PATTERN.test(markup) ? ['The page has an inline style'] : [],
    STATE_CLASS_PATTERN.test(markup) ? ['The page has a state class'] : [],
    hrefProblems(markup),
    labelProblems(markup),
    identifierProblems(markup),
  ].flat();
}

function attributeValue(tag: string, name: string): string | null {
  const pattern = new RegExp(`\\s${name}="([^"]*)"`, 'u');
  const [, value = null] = pattern.exec(` ${tag}`) ?? [];
  return value;
}

function hrefProblems(markup: string): ReadonlyArray<string> {
  const problems: string[] = [];
  for (const { groups } of markup.matchAll(HREF_PATTERN)) {
    const href = groups?.href ?? '';
    if (href.includes('#')) {
      if (href !== `#${SKIP_LINK_TARGET}`) {
        problems.push(`The page uses the hash href ${href}`);
      }
      continue;
    }
    if (href.startsWith('/') || EXTERNAL_ADDRESS_PATTERN.test(href)) {
      continue;
    }
    problems.push(`The page uses the relative href ${href}`);
  }
  return problems;
}

function identifierProblems(markup: string): ReadonlyArray<string> {
  const allowed = referencedNames(markup);
  const seen = new Set<string>();
  const problems: string[] = [];
  for (const { groups } of markup.matchAll(ID_PATTERN)) {
    const name = groups?.name ?? '';
    if (!allowed.has(name)) {
      problems.push(`The page gives ${name} an id`);
    }
    if (seen.has(name)) {
      problems.push(`The page gives ${name} an id more than once`);
    }
    seen.add(name);
  }
  return problems;
}

function isLabeled(field: string, labeledNames: ReadonlySet<string>): boolean {
  const type = attributeValue(field, 'type');
  const id = attributeValue(field, 'id');
  return (
    (type != null && labelFreeInputTypes.has(type)) ||
    attributeValue(field, 'aria-label') != null ||
    attributeValue(field, 'aria-labelledby') != null ||
    (id != null && labeledNames.has(id))
  );
}

function labelProblems(markup: string): ReadonlyArray<string> {
  const labeledNames = new Set<string>();
  const labelRanges: LabelRange[] = [];
  for (const match of markup.matchAll(LABEL_PATTERN)) {
    const [label] = match;
    const target = attributeValue(match.groups?.attributes ?? '', 'for');
    if (target != null) {
      labeledNames.add(target);
    }
    labelRanges.push({ end: match.index + label.length, start: match.index });
  }
  const problems: string[] = [];
  for (const match of markup.matchAll(FIELD_PATTERN)) {
    const [field] = match;
    const isInsideLabel = labelRanges.some(
      ({ end, start }) => start < match.index && match.index < end,
    );
    if (isInsideLabel || isLabeled(field, labeledNames)) {
      continue;
    }
    problems.push(`The page has a form field without a label: ${field}`);
  }
  return problems;
}

function referencedNames(markup: string): ReadonlySet<string> {
  const names = new Set([SKIP_LINK_TARGET]);
  for (const { groups } of markup.matchAll(REFERENCE_PATTERN)) {
    for (const name of (groups?.names ?? '').split(SPACE_PATTERN)) {
      names.add(name);
    }
  }
  for (const { groups } of markup.matchAll(SVG_REFERENCE_PATTERN)) {
    names.add(groups?.name ?? '');
  }
  return names;
}

type LabelRange = { end: number; start: number };
