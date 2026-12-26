import type { Container } from 'postcss';
import { isAtRule, styleRule } from '#source/checks/stylelint/style-rule';

const COMBINATOR_PATTERN = /[\s+>~]/u;
const LETTER_PATTERN = /[a-z]/iu;
const NAME_CHARACTER_PATTERN = /[\w-]/u;
const logicalPseudoNames = new Set(['has', 'is', 'not', 'where']);
const statePseudoNames = new Set([
  'active',
  'after',
  'before',
  'checked',
  'disabled',
  'empty',
  'focus',
  'focus-visible',
  'focus-within',
  'hover',
  'optional',
  'placeholder-shown',
  'required',
  'root',
  'target',
]);
export const selectorRule = styleRule('selector-anchor', (root, report) => {
  root.walkRules((rule) => {
    if (isInsideKeyframes(rule.parent) || selectorIsAnchored(rule.selector)) {
      return;
    }
    report({
      message: `Anchor every part of ${rule.selector.trim()} on a class, an attribute, or a state`,
      node: rule,
    });
  });
});

export function selectorIsAnchored(selector: string): boolean {
  const complexes = splitTopLevel(selector);
  if (complexes.length === 0) {
    return false;
  }
  return complexes.every((complex) => {
    const compounds = splitCompounds(complex);
    return compounds.length > 0 && compounds.every((compound) => compoundIsAnchored(compound));
  });
}

function isInsideKeyframes(parent: Container | undefined): boolean {
  if (!isAtRule(parent)) {
    return false;
  }
  return parent.name.toLowerCase().endsWith('keyframes');
}

function splitTopLevel(text: string): string[] {
  const parts: string[] = [];
  let buffer = '';
  let depth = 0;
  for (const character of text) {
    switch (character) {
      case '(':
        depth += 1;
        break;
      case ')':
        depth -= 1;
        break;
      case ',':
        if (depth === 0) {
          parts.push(buffer);
          buffer = '';
          continue;
        }
        break;
    }
    buffer += character;
  }
  parts.push(buffer);
  return parts.filter((part) => part.trim().length > 0);
}

function splitCompounds(selector: string): string[] {
  const parts: string[] = [];
  let buffer = '';
  let depth = 0;
  for (const character of selector) {
    switch (character) {
      case '(':
        depth += 1;
        break;
      case ')':
        depth -= 1;
        break;
      case '[':
        depth += 1;
        break;
      case ']':
        depth -= 1;
        break;
    }
    const isSeparator = COMBINATOR_PATTERN.test(character);
    if (depth === 0 && isSeparator) {
      parts.push(buffer);
      buffer = '';
      continue;
    }
    buffer += character;
  }
  parts.push(buffer);
  return parts.flatMap((part) => {
    const compound = part.trim();
    return compound.length > 0 ? [compound] : [];
  });
}

function compoundIsAnchored(compound: string): boolean {
  let index = 0;
  let hasAnchor = false;
  while (index < compound.length) {
    const step = readStep(compound, index, hasAnchor);
    if (step == null) {
      return false;
    }
    hasAnchor = step.hasAnchor;
    index = step.index;
  }
  return hasAnchor;
}

function readStep(compound: string, index: number, hasAnchor: boolean): Step | null {
  const character = compound.charAt(index);
  switch (character) {
    case '#':
      return null;
    case '&':
      return { hasAnchor: true, index: index + 1 };
    case '*':
      return null;
    case '.':
      return readNamedStep(compound, index + 1);
    case ':':
      return readPseudoStep(compound, index, hasAnchor);
    case '[': {
      const end = compound.indexOf(']', index);
      return end === -1 ? null : { hasAnchor: true, index: end + 1 };
    }
  }
  if (LETTER_PATTERN.test(character)) {
    return readNamedStep(compound, index);
  }
  return null;
}

function readNamedStep(compound: string, start: number): Step | null {
  const next = readIdentifier(compound, start);
  if (next === start) {
    return null;
  }
  return { hasAnchor: true, index: next };
}

function readPseudoStep(compound: string, index: number, hasAnchor: boolean): Step | null {
  const pseudo = readPseudo(compound, index);
  if (pseudo == null) {
    return null;
  }
  if (pseudo.argument != null && logicalPseudoNames.has(pseudo.name)) {
    return selectorIsAnchored(pseudo.argument) ? { hasAnchor: true, index: pseudo.end } : null;
  }
  if (statePseudoNames.has(pseudo.name) || pseudo.name.startsWith('view-transition')) {
    return { hasAnchor: true, index: pseudo.end };
  }
  return hasAnchor ? { hasAnchor, index: pseudo.end } : null;
}

function readPseudo(text: string, start: number): Pseudo | null {
  const colonEnd = text.charAt(start + 1) === ':' ? start + 1 : start;
  const nameStart = colonEnd + 1;
  const nameEnd = readIdentifier(text, nameStart);
  if (nameEnd === nameStart) {
    return null;
  }
  const name = text.slice(nameStart, nameEnd).toLowerCase();
  if (text.charAt(nameEnd) !== '(') {
    return { end: nameEnd, name };
  }
  let depth = 1;
  let index = nameEnd + 1;
  while (index < text.length && depth > 0) {
    switch (text.charAt(index)) {
      case '(':
        depth += 1;
        break;
      case ')':
        depth -= 1;
        break;
    }
    index += 1;
  }
  if (depth !== 0) {
    return null;
  }
  return { argument: text.slice(nameEnd + 1, index - 1), end: index, name };
}

function readIdentifier(text: string, start: number): number {
  let index = start;
  while (index < text.length && NAME_CHARACTER_PATTERN.test(text.charAt(index))) {
    index += 1;
  }
  return index;
}

type Pseudo = { argument?: string; end: number; name: string };

type Step = { hasAnchor: boolean; index: number };
