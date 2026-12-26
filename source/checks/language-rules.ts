import {
  WORKFLOW_YML_EXTENSION,
  hasExtension,
  isCopyFile,
  isCssFile,
  isHtmlFile,
  isJavaScriptFile,
  isMarkdownFile,
  isMjsFile,
  isTypeScriptSourceFile,
} from '#source/checks/file-kinds';

const COMMENT_MARK_LENGTH = 2;
const deviceWordPattern = /\baparelhos?\b/iu;
const britishSpellings = [
  'analyse',
  'apologise',
  'authorise',
  'behaviour',
  'behaviours',
  'cancelled',
  'cancelling',
  'catalogue',
  'catalogues',
  'centre',
  'centres',
  'colour',
  'colours',
  'customise',
  'emphasise',
  'favourite',
  'favourites',
  'finalise',
  'grey',
  'greys',
  'jewellery',
  'labelled',
  'licence',
  'licences',
  'maximise',
  'minimise',
  'organise',
  'organised',
  'organising',
  'realise',
  'realised',
  'recognise',
  'specialise',
  'summarise',
  'travelling',
];

const portugueseWords = [
  'aporte',
  'aportes',
  'arrematacao',
  'arrematante',
  'arremate',
  'avaliacao',
  'botao',
  'caucao',
  'comissao',
  'condominio',
  'corretagem',
  'cota',
  'cotas',
  'desconto',
  'desocupacao',
  'editais',
  'edital',
  'escritura',
  'funil',
  'imoveis',
  'imovel',
  'lance',
  'lances',
  'leilao',
  'leiloeiro',
  'lote',
  'lotes',
  'matricula',
  'modalidade',
  'parcela',
  'prazo',
  'quadro',
  'reforma',
  'triagem',
  'venda',
  'vistoria',
];

export function copyWordProblems(filePath: string, text: string): ReadonlyArray<string> {
  if (!isCopyFile(filePath) || !deviceWordPattern.test(text)) {
    return [];
  }
  return [`${filePath} says aparelho; the interface says dispositivo`];
}

export function languageProblems(filePath: string, text: string): ReadonlyArray<string> {
  if (isExempt(filePath) || !isText(filePath)) {
    return [];
  }
  const problems: string[] = [];
  const scanned = isMarkdownFile(filePath) ? markdownProse(text) : codeRegions(text);
  if (hasAccent(scanned)) {
    problems.push(`${filePath} uses Portuguese outside the glossary`);
  } else {
    const word = portugueseWord(scanned);
    if (word.length > 0) {
      problems.push(`${filePath} uses the Portuguese word ${word}`);
    }
  }
  const spelling = britishSpelling(scanned);
  if (spelling.length > 0) {
    problems.push(`${filePath} uses the British spelling ${spelling}`);
  }
  return problems;
}

function isExempt(filePath: string): boolean {
  const normalized = filePath.replaceAll('\\', '/');
  return normalized.endsWith('/docs/glossary.md') || normalized.includes('/tests/client/');
}

function isText(filePath: string): boolean {
  return (
    isCssFile(filePath) ||
    isHtmlFile(filePath) ||
    isJavaScriptFile(filePath) ||
    isMarkdownFile(filePath) ||
    isMjsFile(filePath) ||
    isTypeScriptSourceFile(filePath) ||
    hasExtension(filePath, WORKFLOW_YML_EXTENSION)
  );
}

function markdownProse(text: string): string {
  return text
    .replaceAll(/```[\s\S]*?```/gu, ' ')
    .replaceAll(/`[^`]*`/gu, ' ')
    .replaceAll(/https?:\/\/\S+/gu, ' ')
    .replaceAll(/\/[a-z0-9][a-z0-9-]*/gu, ' ');
}

function codeRegions(text: string): string {
  return `${codeWithoutStrings(text)}\n${testTitles(text).join('\n')}`;
}

function testTitles(text: string): ReadonlyArray<string> {
  return [
    ...text.matchAll(
      /(?:test\.describe|test|describe)\(\s*(?<quote>['"`])(?<title>[\s\S]*?)\k<quote>/gu,
    ),
  ].map((match) => match.groups?.title ?? '');
}

function codeWithoutStrings(text: string): string {
  let result = '';
  const stack: string[] = [];
  for (let index = 0; index < text.length; index += 1) {
    const character = text.charAt(index);
    const quote = stack.at(-1) ?? '';
    const step =
      quote.length === 0 ? codeStep(text, index, result) : quotedStep(text, index, quote);
    result += step.output;
    index = step.index;
    if (step.isClosing) {
      stack.pop();
    }
    if (step.opening.length > 0) {
      stack.push(step.opening);
    }
    if (step.isPassthrough) {
      result += character;
    }
  }
  return result;
}

function codeStep(text: string, index: number, result: string): ScanStep {
  const character = text.charAt(index);
  const commentEnd = commentEndAt(text, index);
  if (commentEnd != null) {
    return scanStep({ index: commentEnd - 1, output: text.slice(index, commentEnd) });
  }
  if (character === '/' && regexCanStart(result)) {
    return scanStep({ index: skipRegex(text, index), output: ' ' });
  }
  if (character === '"' || character === "'" || character === '`') {
    return scanStep({ index, opening: character, output: ' ' });
  }
  return scanStep({ index, isPassthrough: true });
}

function commentEndAt(text: string, index: number): number | null {
  switch (text.slice(index, index + COMMENT_MARK_LENGTH)) {
    case '/*': {
      const end = text.indexOf('*/', index + COMMENT_MARK_LENGTH);
      return end === -1 ? text.length : end + COMMENT_MARK_LENGTH;
    }
    case '//': {
      const end = text.indexOf('\n', index);
      return end === -1 ? text.length : end;
    }
  }
  return null;
}

function quotedStep(text: string, index: number, quote: string): ScanStep {
  const character = text.charAt(index);
  if (quote === '{') {
    return templateExpressionStep(character, index);
  }
  if (quote === '`' && character === '$' && text.charAt(index + 1) === '{') {
    return scanStep({ index: index + 1, opening: '{', output: '  ' });
  }
  if (character === '\\') {
    return scanStep({ index: index + 1, output: '  ' });
  }
  return scanStep({ index, isClosing: character === quote, output: ' ' });
}

function templateExpressionStep(character: string, index: number): ScanStep {
  switch (character) {
    case '"':
    case "'":
    case '`':
      return scanStep({ index, opening: character, output: ' ' });
    case '{':
      return scanStep({ index, isPassthrough: true, opening: '{' });
    case '}':
      return scanStep({ index, isClosing: true, output: ' ' });
  }
  return scanStep({ index, isPassthrough: true });
}

function scanStep(partial: ScanStepInput): ScanStep {
  return { isClosing: false, isPassthrough: false, opening: '', output: '', ...partial };
}

function regexCanStart(result: string): boolean {
  const trimmed = result.trimEnd();
  const previous = trimmed.at(-1) ?? '';
  return (
    previous.length === 0 ||
    '([{,:;=?&|~!+-*%^'.includes(previous) ||
    trimmed.endsWith('return') ||
    trimmed.endsWith('case')
  );
}

function skipRegex(text: string, start: number): number {
  let index = start + 1;
  let isCharacterClass = false;
  while (index < text.length) {
    const character = text.charAt(index);
    if (character === '\\') {
      index += COMMENT_MARK_LENGTH;
      continue;
    }
    if (character === '[') {
      isCharacterClass = true;
    } else if (character === ']') {
      isCharacterClass = false;
    } else if (character === '/' && !isCharacterClass) {
      return index;
    } else if (character === '\n') {
      return index;
    }
    index += 1;
  }
  return text.length - 1;
}

function hasAccent(text: string): boolean {
  return /[áàâãéêíóôõúç]/iu.test(text);
}

function portugueseWord(text: string): string {
  return listedWord(text, portugueseWords);
}

function britishSpelling(text: string): string {
  return listedWord(text, britishSpellings);
}

function listedWord(text: string, words: ReadonlyArray<string>): string {
  const tokens = text.toLowerCase().match(/[a-zà-ÿ]+/gu) ?? [];
  for (const token of tokens) {
    const plain = token.normalize('NFD').replaceAll(/\p{M}/gu, '');
    if (words.includes(plain) || words.includes(token)) {
      return token;
    }
  }
  return '';
}

type ScanStep = {
  index: number;
  isClosing: boolean;
  isPassthrough: boolean;
  opening: string;
  output: string;
};

type ScanStepInput = Partial<ScanStep> & Pick<ScanStep, 'index'>;
