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

export function missingKeyframeNames(text: string): ReadonlyArray<string> {
  const stripped = stripCssComments(stripCssStrings(text));
  const defined = new Set<string>();
  for (const [, name = ''] of stripped.matchAll(/@keyframes\s+([a-z0-9_-]+)/giu)) {
    defined.add(name.toLowerCase());
  }
  const missing = new Set<string>();
  for (const [, value = ''] of stripped.matchAll(/animation(?:-name)?\s*:\s*([^;}{]+)/giu)) {
    for (const token of value.split(/[,\s]+/u)) {
      const name = token.trim().toLowerCase();
      if (!isAnimationName(name) || defined.has(name)) {
        continue;
      }
      missing.add(name);
    }
  }
  return [...missing];
}

function isAnimationName(name: string): boolean {
  const isValue = name.startsWith('!') || name.includes('(') || /^[\d.-]/u.test(name);
  return name.length > 0 && !isValue && !animationKeywords.has(name);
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
  return text.replaceAll(/\/\*[\s\S]*?\*\//gu, ' ');
}
