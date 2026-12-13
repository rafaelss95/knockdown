import {
  WORKFLOW_YML_EXTENSION,
  hasExtension,
  isAstroFile,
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

const brandNames = ['Knockdown'];

export function copyWordProblems(filePath: string, text: string): readonly string[] {
  if (!isCopyFile(filePath) || !deviceWordPattern.test(text)) {
    return [];
  }
  return [`${filePath} says aparelho; the interface says dispositivo`];
}

export function languageProblems(filePath: string, text: string): readonly string[] {
  if (isExempt(filePath) || !isText(filePath)) {
    return [];
  }
  const problems: string[] = [];
  const scanned = isMarkdownFile(filePath) ? markdownProse(text) : codeRegions(text);
  if (hasAccent(scanned)) {
    problems.push(`${filePath} uses Portuguese outside the glossary and the CAIXA format`);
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
  return (
    normalized.endsWith('/docs/glossary.md') ||
    normalized.endsWith('/language-rules.ts') ||
    normalized.endsWith('/package-lock.json') ||
    normalized.endsWith('/source/adapters/caixa/caixa-format.ts') ||
    normalized.endsWith('/source/adapters/email/digest-email.ts') ||
    normalized.endsWith('/source/application/cost-template.ts') ||
    isCopyFile(normalized) ||
    normalized.includes('/tests/client/') ||
    normalized.includes('/tests/fixtures/')
  );
}

function isText(filePath: string): boolean {
  return (
    isAstroFile(filePath) ||
    isCssFile(filePath) ||
    isHtmlFile(filePath) ||
    isJavaScriptFile(filePath) ||
    isMarkdownFile(filePath) ||
    isMjsFile(filePath) ||
    isTypeScriptSourceFile(filePath) ||
    hasExtension(filePath, WORKFLOW_YML_EXTENSION)
  );
}

function withoutBrand(text: string): string {
  let result = text;
  for (const name of brandNames) {
    result = result.replaceAll(name, ' ');
  }
  return result;
}

function markdownProse(text: string): string {
  return withoutBrand(text)
    .replace(/```[\s\S]*?```/gu, ' ')
    .replace(/`[^`]*`/gu, ' ')
    .replace(/https?:\/\/\S+/gu, ' ')
    .replace(/\/[a-z0-9][a-z0-9-]*/gu, ' ');
}

function codeRegions(text: string): string {
  return `${codeWithoutStrings(text)}\n${testTitles(text).join('\n')}`;
}

function testTitles(text: string): readonly string[] {
  const titles: string[] = [];
  for (const match of text.matchAll(/(?:test\.describe|test|describe)\(\s*(['"`])([\s\S]*?)\1/gu)) {
    const title = match[2];
    if (title != null) {
      titles.push(title);
    }
  }
  return titles;
}

function codeWithoutStrings(text: string): string {
  let result = '';
  const stack: string[] = [];
  for (let index = 0; index < text.length; index += 1) {
    const character = text.charAt(index);
    const quote = stack.at(-1) ?? '';
    if (quote === '`' && character === '$' && text.charAt(index + 1) === '{') {
      stack.push('{');
      result += '  ';
      index += 1;
      continue;
    }
    if (quote === '{') {
      if (character === '{') {
        stack.push('{');
        result += character;
        continue;
      } else if (character === '}') {
        stack.pop();
        result += ' ';
        continue;
      } else if (character === '"' || character === "'" || character === '`') {
        stack.push(character);
        result += ' ';
        continue;
      }
      result += character;
      continue;
    }
    if (quote === '"' || quote === "'" || quote === '`') {
      if (character === '\\') {
        index += 1;
        result += '  ';
        continue;
      } else if (character === quote) {
        stack.pop();
      }
      result += ' ';
      continue;
    }
    if (character === '/' && text.charAt(index + 1) === '/') {
      const end = text.indexOf('\n', index);
      const next = end === -1 ? text.length : end;
      result += text.slice(index, next);
      index = next - 1;
      continue;
    }
    if (character === '/' && text.charAt(index + 1) === '*') {
      const end = text.indexOf('*/', index + COMMENT_MARK_LENGTH);
      const next = end === -1 ? text.length : end + COMMENT_MARK_LENGTH;
      result += text.slice(index, next);
      index = next - 1;
      continue;
    }
    if (character === '/' && regexCanStart(result)) {
      index = skipRegex(text, index);
      result += ' ';
      continue;
    }
    if (character === '"' || character === "'" || character === '`') {
      stack.push(character);
      result += ' ';
      continue;
    }
    result += character;
  }
  return result;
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

function listedWord(text: string, words: readonly string[]): string {
  const tokens = text.toLowerCase().match(/[a-zà-ÿ]+/gu) ?? [];
  for (const token of tokens) {
    const plain = token.normalize('NFD').replace(/\p{M}/gu, '');
    if (words.includes(plain) || words.includes(token)) {
      return token;
    }
  }
  return '';
}
