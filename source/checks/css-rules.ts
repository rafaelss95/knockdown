const allowedBorderWords = new Set([
  'currentcolor',
  'dashed',
  'dotted',
  'double',
  'groove',
  'hidden',
  'inset',
  'none',
  'outset',
  'ridge',
  'solid',
  'transparent',
]);

const allowedColorWords = new Set([
  'currentcolor',
  'inherit',
  'initial',
  'none',
  'revert',
  'revert-layer',
  'transparent',
  'unset',
]);

const colorPropertyNames = new Set([
  'accent-color',
  'background',
  'background-color',
  'border-color',
  'caret-color',
  'color',
  'column-rule-color',
  'fill',
  'outline-color',
  'stroke',
  'text-decoration-color',
]);

enum FrameKind {
  CONDITIONAL = 'conditional',
  KEYFRAMES = 'keyframes',
  RULE = 'rule',
}

type CompoundStep = {
  hasSeenAnchor: boolean;
  index: number;
};

type CssDeclaration = {
  property: string;
  value: string;
};

type PseudoRead = {
  argument: string;
  functional: boolean;
  name: string;
  nextIndex: number;
};

export function cssProblems(filePath: string, text: string): readonly string[] {
  const problems: string[] = [];
  if (hasCssComment(text)) {
    problems.push(`${filePath} has a comment`);
  }
  if (hasPixelOrEm(text)) {
    problems.push(`${filePath} uses px or em instead of rem`);
  }
  problems.push(...colorProblems(filePath, text));
  problems.push(...fontProblems(filePath, text));
  problems.push(...borderProblems(filePath, text));
  problems.push(...selectorProblems(filePath, text));
  return problems;
}

const animationKeywords = new Set([
  'alternate',
  'alternate-reverse',
  'backwards',
  'both',
  'ease',
  'ease-in',
  'ease-in-out',
  'ease-out',
  'forwards',
  'infinite',
  'linear',
  'none',
  'normal',
  'paused',
  'reverse',
  'running',
  'step-end',
  'step-start',
]);

export function missingKeyframeNames(text: string): readonly string[] {
  const stripped = stripCssComments(stripCssStrings(text));
  const defined = new Set<string>();
  for (const match of stripped.matchAll(/@keyframes\s+([a-z0-9_-]+)/giu)) {
    const name = match[1]?.toLowerCase();
    if (name != null) {
      defined.add(name);
    }
  }
  const missing: string[] = [];
  const seen = new Set<string>();
  for (const match of stripped.matchAll(/animation(?:-name)?\s*:\s*([^;}{]+)/giu)) {
    const value = match[1];
    if (value == null) {
      continue;
    }
    for (const token of value.split(/[,\s]+/u)) {
      const name = token.trim().toLowerCase();
      if (
        name.length === 0 ||
        name.startsWith('!') ||
        name.includes('(') ||
        animationKeywords.has(name) ||
        /^[\d.-]/u.test(name)
      ) {
        continue;
      }
      if (defined.has(name) || seen.has(name)) {
        continue;
      }
      seen.add(name);
      missing.push(name);
    }
  }
  return missing;
}

function colorProblems(filePath: string, text: string): readonly string[] {
  const problems: string[] = [];
  for (const declaration of declarations(text)) {
    if (!colorPropertyNames.has(declaration.property)) {
      continue;
    }
    if (!colorValueIsVariable(declaration.property, declaration.value)) {
      problems.push(`${filePath} ${declaration.property} must use a CSS variable`);
    }
  }
  return problems;
}

function fontProblems(filePath: string, text: string): readonly string[] {
  const values: string[] = [];
  for (const declaration of declarations(text)) {
    if (declaration.property === 'font-family') {
      values.push(declaration.value.trim().toLowerCase());
    }
  }
  const distinct = new Set(values);
  const problems: string[] = [];
  if (distinct.size > 1) {
    problems.push(`${filePath} uses more than one font`);
  }
  for (const value of distinct) {
    if (!value.startsWith('var(')) {
      problems.push(`${filePath} font-family must use a CSS variable`);
      break;
    }
  }
  return problems;
}

function borderProblems(filePath: string, text: string): readonly string[] {
  for (const declaration of declarations(text)) {
    if (!isBorderDeclaration(declaration.property)) {
      continue;
    }
    if (borderValueIsInvalid(declaration.value)) {
      return [`${filePath} border must use rem and a CSS variable`];
    }
  }
  return [];
}

function isBorderDeclaration(property: string): boolean {
  return property === 'border' || (property.startsWith('border-') && !property.endsWith('-radius'));
}

function selectorProblems(filePath: string, text: string): readonly string[] {
  const problems: string[] = [];
  const prepared = stripCssComments(stripCssStrings(text));
  for (const selector of collectSelectors(prepared)) {
    if (selector.includes(':global(')) {
      continue;
    }
    if (!selectorIsClassBased(selector)) {
      problems.push(`${filePath} selector is not a class: ${selector.trim()}`);
    }
  }
  return problems;
}

function declarations(text: string): readonly CssDeclaration[] {
  const found: CssDeclaration[] = [];
  const pattern = /([a-z-]+)\s*:\s*([^;{}]+)/giu;
  for (const match of stripCssStrings(text).matchAll(pattern)) {
    const property = match[1]?.toLowerCase();
    const value = match[2]?.trim();
    if (property == null || value == null) {
      continue;
    }
    found.push({ property, value });
  }
  return found;
}

function colorValueIsVariable(property: string, value: string): boolean {
  const normalized = value.trim().toLowerCase();
  if (normalized.startsWith('var(') || allowedColorWords.has(normalized)) {
    return true;
  }
  if (property === 'background' && normalized.startsWith('url(')) {
    return true;
  }
  if (
    normalized.startsWith('linear-gradient(') ||
    normalized.startsWith('radial-gradient(') ||
    normalized.startsWith('conic-gradient(') ||
    normalized.startsWith('color-mix(')
  ) {
    const withoutVariables = value.replace(/var\([^)]*\)/gu, ' ');
    return (
      !/#[0-9a-f]{3,8}\b/iu.test(withoutVariables) &&
      !/\b(?:hwb|lab|lch|oklab|oklch|rgb|rgba|hsl|hsla)\(/iu.test(withoutVariables)
    );
  }
  return false;
}

function borderValueIsInvalid(value: string): boolean {
  const withoutVariables = value.replace(/var\([^)]*\)/gu, ' ');
  const withoutLengths = withoutVariables.replace(/\d*\.?\d+rem\b/giu, ' ');
  if (/#[0-9a-f]{3,8}\b/iu.test(withoutLengths)) {
    return true;
  }
  if (/\b(?:hwb|lab|lch|oklab|oklch|rgb|rgba|hsl|hsla)\(/iu.test(withoutLengths)) {
    return true;
  }
  if (/\b(?:medium|thick|thin)\b/iu.test(withoutLengths)) {
    return true;
  }
  const words = withoutLengths.match(/[a-z]+/giu) ?? [];
  return words.some((word) => !allowedBorderWords.has(word.toLowerCase()));
}

function hasCssComment(text: string): boolean {
  const stripped = stripCssStrings(text);
  return stripped.includes('/*') || /(^|[^:])\/\//mu.test(stripped);
}

function hasPixelOrEm(text: string): boolean {
  const stripped = stripCssStrings(text);
  return /\dpx\b/iu.test(stripped) || /\dem\b/iu.test(stripped);
}

function stripCssStrings(text: string): string {
  let result = '';
  let quote = '';
  for (let index = 0; index < text.length; index += 1) {
    const character = text.charAt(index);
    if (quote.length > 0) {
      result += ' ';
      if (character === quote && text.charAt(index - 1) !== '\\') {
        quote = '';
      }
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      result += ' ';
      continue;
    }
    result += character;
  }
  return result;
}

function stripCssComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//gu, ' ');
}

function collectSelectors(text: string): readonly string[] {
  const selectors: string[] = [];
  const frames: FrameKind[] = [];
  let buffer = '';
  for (let index = 0; index < text.length; index += 1) {
    const character = text.charAt(index);
    if (character === '{') {
      const prelude = buffer.trim();
      buffer = '';
      const parent = currentFrame(frames);
      const next = frameForPrelude(prelude, parent);
      if (
        next === FrameKind.RULE &&
        parent !== FrameKind.KEYFRAMES &&
        !prelude.startsWith('@') &&
        prelude.length > 0
      ) {
        selectors.push(prelude);
      }
      frames.push(next);
      continue;
    } else if (character === '}') {
      frames.pop();
      buffer = '';
      continue;
    } else if (character === ';' && currentFrame(frames) !== FrameKind.RULE) {
      buffer = '';
      continue;
    }
    if (currentFrame(frames) === FrameKind.RULE || currentFrame(frames) === FrameKind.KEYFRAMES) {
      continue;
    }
    buffer += character;
  }
  return selectors;
}

function frameForPrelude(prelude: string, parent: FrameKind | null): FrameKind {
  if (prelude.startsWith('@')) {
    const separator = prelude.search(/[\s(]/u);
    const name = (separator === -1 ? prelude : prelude.slice(0, separator)).toLowerCase();
    if (name === '@keyframes') {
      return FrameKind.KEYFRAMES;
    }
    if (name === '@font-face' || name === '@page') {
      return FrameKind.RULE;
    }
    return FrameKind.CONDITIONAL;
  }
  if (parent === FrameKind.KEYFRAMES) {
    return FrameKind.RULE;
  }
  return FrameKind.RULE;
}

function currentFrame(frames: readonly FrameKind[]): FrameKind | null {
  const frame = frames.at(-1);
  if (frame == null) {
    return null;
  }
  return frame;
}

function selectorIsClassBased(selector: string): boolean {
  if (selector.replaceAll(/\s+/gu, ' ').trim() === '*, *::before, *::after') {
    return true;
  }
  const complexes = splitTopLevel(selector, ',');
  if (complexes.length === 0) {
    return false;
  }
  for (const complex of complexes) {
    const compounds = splitCompounds(complex);
    if (compounds.length === 0 || compounds.some((compound) => !compoundIsClassBased(compound))) {
      return false;
    }
  }
  return true;
}

function splitTopLevel(text: string, separator: string): string[] {
  const parts: string[] = [];
  let buffer = '';
  let depth = 0;
  for (const character of text) {
    if (character === '(') {
      depth += 1;
      buffer += character;
      continue;
    } else if (character === ')') {
      depth -= 1;
      buffer += character;
      continue;
    } else if (character === separator && depth === 0) {
      if (buffer.trim().length > 0) {
        parts.push(buffer);
      }
      buffer = '';
      continue;
    }
    buffer += character;
  }
  if (buffer.trim().length > 0) {
    parts.push(buffer);
  }
  return parts;
}

function splitCompounds(selector: string): string[] {
  const parts: string[] = [];
  let buffer = '';
  let depth = 0;
  for (const character of selector) {
    switch (character) {
      case '(': {
        depth += 1;
        buffer += character;
        continue;
      }
      case ')': {
        depth -= 1;
        buffer += character;
        continue;
      }
      case '[': {
        depth += 1;
        buffer += character;
        continue;
      }
      case ']': {
        depth -= 1;
        buffer += character;
        continue;
      }
    }
    const isCombinator = character === '>' || character === '+' || character === '~';
    if (depth === 0 && (isCombinator || /\s/u.test(character))) {
      if (buffer.trim().length > 0) {
        parts.push(buffer.trim());
      }
      buffer = '';
      continue;
    }
    buffer += character;
  }
  if (buffer.trim().length > 0) {
    parts.push(buffer.trim());
  }
  return parts;
}

function compoundIsClassBased(compound: string): boolean {
  let index = 0;
  let hasSeenAnchor = false;
  while (index < compound.length) {
    const step = readCompoundStep(compound, index, hasSeenAnchor);
    if (step == null) {
      return false;
    }
    hasSeenAnchor = step.hasSeenAnchor;
    index = step.index;
  }
  return hasSeenAnchor;
}

function readCompoundStep(
  compound: string,
  index: number,
  hasSeenAnchor: boolean,
): CompoundStep | null {
  const character = compound.charAt(index);
  if (character === '.') {
    return readClassStep(compound, index);
  }
  if (character === '&') {
    return { hasSeenAnchor: true, index: index + 1 };
  }
  if (character === '#' || character === '*') {
    return null;
  }
  if (/[a-z]/iu.test(character)) {
    return readElementStep(compound, index);
  }
  if (character === ':') {
    return readPseudoStep(compound, index, hasSeenAnchor);
  }
  if (character === '[') {
    return readAttributeStep(compound, index);
  }
  return null;
}

function readClassStep(compound: string, index: number): CompoundStep | null {
  const start = index + 1;
  const next = readIdentifier(compound, start);
  if (next === start) {
    return null;
  }
  return { hasSeenAnchor: true, index: next };
}

function readElementStep(compound: string, index: number): CompoundStep | null {
  const next = readIdentifier(compound, index);
  if (next === index) {
    return null;
  }
  return { hasSeenAnchor: true, index: next };
}

function readPseudoStep(
  compound: string,
  index: number,
  hasSeenAnchor: boolean,
): CompoundStep | null {
  const pseudo = readPseudo(compound, index);
  if (pseudo == null) {
    return null;
  }
  if (pseudo.functional && isLogicalPseudo(pseudo.name)) {
    if (!selectorIsClassBased(pseudo.argument)) {
      return null;
    }
    return { hasSeenAnchor: true, index: pseudo.nextIndex };
  }
  if (statePseudo(pseudo.name) || pseudo.name.startsWith('view-transition')) {
    return { hasSeenAnchor: true, index: pseudo.nextIndex };
  }
  if (!hasSeenAnchor) {
    return null;
  }
  return { hasSeenAnchor, index: pseudo.nextIndex };
}

function readAttributeStep(compound: string, index: number): CompoundStep | null {
  const end = compound.indexOf(']', index);
  if (end === -1) {
    return null;
  }
  return { hasSeenAnchor: true, index: end + 1 };
}

function statePseudo(name: string): boolean {
  return (
    name === 'active' ||
    name === 'after' ||
    name === 'before' ||
    name === 'checked' ||
    name === 'disabled' ||
    name === 'empty' ||
    name === 'focus' ||
    name === 'focus-visible' ||
    name === 'focus-within' ||
    name === 'hover' ||
    name === 'optional' ||
    name === 'placeholder-shown' ||
    name === 'required' ||
    name === 'root' ||
    name === 'target'
  );
}

function isLogicalPseudo(name: string): boolean {
  return name === 'has' || name === 'is' || name === 'not' || name === 'where';
}

function readPseudo(text: string, start: number): PseudoRead | null {
  let index = start + 1;
  if (text.charAt(index) === ':') {
    index += 1;
  }
  const nameStart = index;
  index = readIdentifier(text, index);
  if (index === nameStart) {
    return null;
  }
  const name = text.slice(nameStart, index).toLowerCase();
  if (text.charAt(index) !== '(') {
    return { argument: '', functional: false, name, nextIndex: index };
  }
  const argumentStart = index + 1;
  let depth = 1;
  index += 1;
  while (index < text.length && depth > 0) {
    const character = text.charAt(index);
    switch (character) {
      case '(': {
        depth += 1;
        break;
      }
      case ')': {
        depth -= 1;
        break;
      }
    }
    index += 1;
  }
  if (depth !== 0) {
    return null;
  }
  return {
    argument: text.slice(argumentStart, index - 1),
    functional: true,
    name,
    nextIndex: index,
  };
}

function readIdentifier(text: string, start: number): number {
  let index = start;
  while (index < text.length && /[\w-]/u.test(text.charAt(index))) {
    index += 1;
  }
  return index;
}
