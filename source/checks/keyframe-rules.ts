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
