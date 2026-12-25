import ts from 'typescript';
import {
  everyNodeProblems,
  isCopyFile,
  isCssFile,
  isHtmlFile,
  isScriptFile,
} from '#source/checks/file-kinds';

const negativeWords = ['cannot', 'hasno', 'isnot', 'isun', 'no', 'non', 'nor', 'not'];
const negativePrefixes = [
  [
    'dis',
    ['allow', 'allowed', 'appear', 'appeared', 'connect', 'connected', 'like', 'miss', 'missed'],
  ],
  [
    'un',
    [
      'able',
      'available',
      'checked',
      'expected',
      'finished',
      'seen',
      'selected',
      'set',
      'supported',
      'used',
    ],
  ],
] as const;

export function polarityProblems(filePath: string, text: string): readonly string[] {
  if (isScriptFile(filePath)) {
    return scriptProblems(filePath, text);
  }
  if (isCssFile(filePath) || isHtmlFile(filePath)) {
    return classProblems(filePath, text);
  }
  return [];
}

function isMatcher(node: ts.Identifier): boolean {
  return (
    node.text === 'not' && ts.isPropertyAccessExpression(node.parent) && node.parent.name === node
  );
}

function scriptProblems(filePath: string, text: string): readonly string[] {
  if (isCopyFile(filePath)) {
    return [];
  }
  const problems = everyNodeProblems(filePath, text, (node) => {
    const isName = ts.isIdentifier(node) && !isMatcher(node);
    const isQuotedKey =
      ts.isStringLiteral(node) && ts.isPropertyAssignment(node.parent) && node.parent.name === node;
    return isName || isQuotedKey ? nameProblem(filePath, node.text) : [];
  });
  return unique(problems);
}

function classProblems(filePath: string, text: string): readonly string[] {
  const problems: string[] = [];
  for (const match of text.matchAll(/(?:^|[^-\w])\.(-?[_a-z][\w-]*)/giu)) {
    const name = match[1];
    if (name != null) {
      problems.push(...nameProblem(filePath, name));
    }
  }
  for (const match of text.matchAll(/\bclass(?:Name)?="([^"]*)"/gu)) {
    const value = match[1] ?? '';
    for (const name of value.split(/\s+/u)) {
      if (name.length > 0) {
        problems.push(...nameProblem(filePath, name));
      }
    }
  }
  return unique(problems);
}

function nameProblem(filePath: string, name: string): readonly string[] {
  for (const segment of segments(name)) {
    if (negativeWords.includes(segment) || negativePrefix(segment)) {
      return [`${filePath} uses the negative name ${name}`];
    }
  }
  return [];
}

function segments(name: string): readonly string[] {
  return name
    .replaceAll(/([a-z])([A-Z])/gu, '$1 $2')
    .toLowerCase()
    .split(/[^a-z]+/u)
    .filter((segment) => segment.length > 0);
}

function negativePrefix(segment: string): boolean {
  for (const [prefix, stems] of negativePrefixes) {
    if (!segment.startsWith(prefix) || segment.length === prefix.length) {
      continue;
    }
    const rest = segment.slice(prefix.length);
    if ((stems as readonly string[]).includes(rest)) {
      return true;
    }
  }
  return false;
}

function unique(problems: readonly string[]): readonly string[] {
  return [...new Set(problems)];
}
