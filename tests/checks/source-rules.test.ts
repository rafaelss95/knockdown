import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { booleanPrefixViolationMessage } from '#source/checks/boolean-prefix-rules';
import { checkSourceRules } from '#source/checks/source-rules';
import { repositoryRoot } from '#tests/repository-root';
import { writeTree } from '#tests/temporary-files';

const card = [
  ':root {',
  '  --font-text: Georgia;',
  '  --ink: #112233;',
  '}',
  '',
  '.card {',
  '  border: 0.0625rem solid var(--ink);',
  '  color: var(--ink);',
  '}',
  '',
  '.muted {',
  '  background: url(https://example.test/paper.png);',
  '  color: transparent;',
  '  content: "1px /*";',
  '  font-family: var(--font-text);',
  '}',
  '',
  '.card:hover,',
  '.card > .title,',
  '.card:not(.hidden),',
  '.card::before,',
  '.card[data-open] {',
  '  color: var(--ink);',
  '}',
  '',
  '@media (min-width: 40rem) {',
  '  .card { padding: 1rem; }',
  '}',
  '',
  '@font-face { font-family: var(--font-text); }',
  '',
  '@keyframes press {',
  '  from { transform: scale(1); }',
  '',
  '  to { transform: scale(0.98); }',
  '}',
  '',
  '.button:active { animation: press 0.2s; }',
  '',
].join('\n');
const REPOSITORY_CHECK_TIMEOUT_IN_MILLISECONDS = 60_000;

describe('source rules', () => {
  test(
    'accepts this repository',
    () => {
      expect(checkSourceRules(repositoryRoot())).toEqual([]);
    },
    REPOSITORY_CHECK_TIMEOUT_IN_MILLISECONDS,
  );
  test('accepts class selectors, variables, and rem', () => {
    const root = writeTree({ 'theme.css': card });
    expect(checkSourceRules(root)).toEqual([]);
  });
  test('rejects undefined CSS custom properties', () => {
    const root = writeTree({
      'theme.css': '.card { color: var(--missing-token, pink); }\n',
    });
    expect(checkSourceRules(root).some((problem) => problem.includes('--missing-token'))).toBe(
      true,
    );
  });
  test('rejects comments, px, em, raw colors, extra fonts, and element selectors', () => {
    const root = writeTree({
      'theme.css': [
        '/* note */',
        'button { color: red; }',
        '#menu { color: #ffffff; }',
        ':hover { color: rgb(0, 0, 0); }',
        '.card { border: thick solid red; font-family: Georgia; font-size: 1em; }',
        '.wide { font-family: var(--font-display); padding: 1px; }',
        '// late',
        '@keyframes one { from { opacity: 1; } }',
        '@keyframes two { from { opacity: 1; } }',
        '',
      ].join('\n'),
    });
    const problems = checkSourceRules(root);
    expect(problems.some((problem) => problem.includes('has a comment'))).toBe(true);
    expect(problems.some((problem) => problem.includes('px or em'))).toBe(true);
    expect(problems.some((problem) => problem.includes('color must use a CSS variable'))).toBe(
      true,
    );
    expect(problems.some((problem) => problem.includes('more than one font'))).toBe(true);
    expect(
      problems.some((problem) => problem.includes('font-family must use a CSS variable')),
    ).toBe(true);
    expect(problems.some((problem) => problem.includes('border must use rem'))).toBe(true);
    expect(problems.some((problem) => problem.includes('selector is not a class'))).toBe(true);
  });
  test('accepts independent keyframes in separate style files', () => {
    const root = writeTree({
      'first.css':
        ':root { --ink: #112233; }\n\n@keyframes one { from { opacity: 1; } }\n\n.card { color: var(--ink); }\n',
      'second.css':
        ':root { --ink: #112233; }\n\n@keyframes two { from { opacity: 1; } }\n\n.card { color: var(--ink); }\n',
    });
    expect(checkSourceRules(root).some((problem) => problem.includes('CSS animation'))).toBe(false);
  });
  test('rejects interfaces, literal unions, comments, and visible text in TypeScript', () => {
    const root = writeTree({
      'sample.ts': [
        'interface Sample {',
        '  name: string;',
        '}',
        "type Status = 'open' | 'closed';",
        "type Pair = ('left' | 'right');",
        'type Mixed = string | number;',
        'type Named = Success | Failure;',
        'const value = 1;',
        '',
      ].join('\n'),
      'source/copy.ts': "export const copy = { greeting: 'Hello' };\n",
      'view.tsx': [
        'export function View() {',
        '  return <p>Hello <img alt="Flower" style={{ color: \'red\' }} />{copy.greeting}</p>;',
        '}',
        '',
      ].join('\n'),
    });
    const problems = checkSourceRules(root);
    expect(
      problems.some((problem) => problem.includes('sample.ts') && problem.includes('interface')),
    ).toBe(true);
    expect(
      problems.some(
        (problem) => problem.includes('sample.ts') && problem.includes('literal union'),
      ),
    ).toBe(true);
    expect(
      problems.some((problem) => problem.includes('view.tsx') && problem.includes('visible text')),
    ).toBe(true);
    expect(
      problems.some((problem) => problem.includes('view.tsx') && problem.includes('inline style')),
    ).toBe(true);
    expect(problems.some((problem) => problem.includes(`${root}/source/copy.ts`))).toBe(false);
  });
  test('rejects a line comment and a block comment', () => {
    const line = writeTree({ 'sample.ts': 'const value = 1; // note\n' });
    const block = writeTree({ 'sample.ts': '/* note */\nconst value = 1;\n' });
    expect(checkSourceRules(line).some((problem) => problem.includes('has a comment'))).toBe(true);
    expect(checkSourceRules(block).some((problem) => problem.includes('has a comment'))).toBe(true);
  });
  test('reads border colors and selector functions', () => {
    const root = writeTree({
      'theme.css': [
        '@import paper.css;',
        '@page { margin: 1rem; }',
        '.card[data-label="a"] { border: 0.0625rem solid #fff; color: var(--ink); }',
        ".card[data-label='b'] { border: 0.0625rem solid rgb(0, 0, 0); }",
        '.card { border-width: 0.0625rem; color: var(--ink); }',
        '.parent > & { color: var(--ink); }',
        '.card:is(.open, .wide) { color: var(--ink); }',
        '.card:where(.open) { color: var(--ink); }',
        '.card:has(.title) { color: var(--ink); }',
        '.card:nth-child(2) { color: var(--ink); }',
        ':nth-child(2) { color: var(--ink); }',
        '. { color: var(--ink); }',
        '[data-open] { color: var(--ink); }',
        '.card[data-open { color: var(--ink); }',
        '.card: { color: var(--ink); }',
        '.card:is(.card { color: var(--ink); }',
        '.card:is(div) { color: var(--ink); }',
        '.card:is(.a:not(.b)) { color: var(--ink); }',
        '',
      ].join('\n'),
    });
    const problems = checkSourceRules(root);
    expect(problems.some((problem) => problem.includes('border must use rem'))).toBe(true);
    expect(problems.some((problem) => problem.includes('selector is not a class'))).toBe(true);
  });
  test('rejects a relative import and accepts a subpath import', () => {
    const neighbor = ["'.", "/neighbor.ts'"].join('');
    const paper = ['".', '/paper.css"'].join('');
    const relative = writeTree({
      'sample.ts': `import { value } from ${neighbor};\nexport const value = 1;\n`,
      'sheet.css': `@import ${paper};\n.card { color: var(--ink); }\n`,
    });
    const subpath = writeTree({
      'sample.ts': 'import { copy } from "#source/copy";\nexport const copy = {};\n',
    });
    expect(checkSourceRules(relative).some((problem) => problem.includes('relative import'))).toBe(
      true,
    );
    expect(checkSourceRules(relative).some((problem) => problem.includes('./paper.css'))).toBe(
      true,
    );
    expect(checkSourceRules(subpath).some((problem) => problem.includes('relative import'))).toBe(
      false,
    );
  });
  test('accepts the name of the Solid package and still rejects the abbreviation elsewhere', () => {
    const shortName = ['j', 's'].join('');
    const root = writeTree({
      'screen.ts': `import { createSignal } from "solid-${shortName}";\nexport const signal = createSignal;\n`,
    });
    const abbreviated = writeTree({
      'screen.tsx': `export const ${shortName}Value = <p />;\n`,
    });
    expect(checkSourceRules(root).some((problem) => problem.includes('abbreviation'))).toBe(false);
    expect(checkSourceRules(abbreviated).some((problem) => problem.includes('abbreviation'))).toBe(
      true,
    );
  });
  test('accepts the image directive of a content security policy', () => {
    const shortName = ['i', 'mg'].join('');
    const policy = writeTree({
      'headers.ts': `export const policy = "default-src 'self'; ${shortName}-src 'self';";\n`,
    });
    const abbreviated = writeTree({
      'screen.ts': `export const ${shortName}Size = 1;\n`,
    });
    expect(checkSourceRules(policy).some((problem) => problem.includes('abbreviation'))).toBe(
      false,
    );
    expect(checkSourceRules(abbreviated).some((problem) => problem.includes('abbreviation'))).toBe(
      true,
    );
  });
  test('rejects an abbreviated class name', () => {
    const name = ['b', 'tn'].join('');
    const root = writeTree({
      'page.astro': `---\nconst value = 1;\n---\n<div class="${name}"></div>\n`,
    });
    expect(checkSourceRules(root).some((problem) => problem.includes('abbreviation'))).toBe(true);
  });
  test('rejects Portuguese test titles and British spelling', () => {
    const title = ['o', 'botao', 'abre'].join(' ');
    const call = ['te', 'st'].join('');
    const portuguese = writeTree({
      'sample.test.js': `${call}(${JSON.stringify(title)}, () => {});\n`,
    });
    const spelling = ['colo', 'ur'].join('');
    const british = writeTree({
      'theme.css': `/* ${spelling} */\n.card { color: var(--ink); }\n`,
    });
    const american = writeTree({
      'theme.css': '/* color */\n.card { color: var(--ink); }\n',
    });
    expect(checkSourceRules(portuguese).some((problem) => problem.includes('Portuguese'))).toBe(
      true,
    );
    expect(checkSourceRules(british).some((problem) => problem.includes('British'))).toBe(true);
    expect(checkSourceRules(american).some((problem) => problem.includes('British'))).toBe(false);
  });
  test('allows faq and an element selector for a disabled button', () => {
    const faq = writeTree({
      'page.astro': '---\nconst value = 1;\n---\n<div class="faq-item"></div>\n',
    });
    const button = writeTree({
      'theme.css': 'button:disabled, [aria-disabled="true"] { cursor: not-allowed; }\n',
    });
    expect(checkSourceRules(faq)).toEqual([]);
    expect(checkSourceRules(button)).toEqual([]);
  });
  test('rejects a Portuguese file name and a missing keyframe', () => {
    const root = writeTree({
      'public/assets/kit-de-festa.svg': '<svg></svg>\n',
      'theme.css': '.card { animation: bounce 1s; color: var(--ink); }\n',
    });
    const problems = checkSourceRules(root);
    expect(problems.some((problem) => problem.includes('Portuguese prepositions'))).toBe(true);
    expect(problems.some((problem) => problem.includes('bounce'))).toBe(true);
  });
  test('rejects deep nesting and a negative name', () => {
    const deep = writeTree({
      'sample.ts': 'export const isNotReady = true;\n',
      'source/one/two/three/four/page.ts': 'export const value = 1;\n',
      'theme.css': '.one .two .three .four { color: var(--ink); }\n',
    });
    const allowed = writeTree({
      'source/one/two/three/page.ts': 'export const hasItems = true;\n',
      'theme.css':
        "button:disabled, [aria-disabled='true'] { cursor: not-allowed; }\n.note { color: var(--ink); }\n",
    });
    const problems = checkSourceRules(deep);
    expect(problems.some((problem) => problem.includes('folders deep'))).toBe(true);
    expect(problems.some((problem) => problem.includes('nested'))).toBe(true);
    expect(problems.some((problem) => problem.includes('negative name'))).toBe(true);
    expect(checkSourceRules(allowed).some((problem) => problem.includes('negative'))).toBe(false);
    expect(checkSourceRules(allowed).some((problem) => problem.includes('folders deep'))).toBe(
      false,
    );
  });
  test('rejects a pull request workflow that runs while the pull request is draft', () => {
    const draft = writeTree({
      '.github/workflows/ci.yml': [
        'on:',
        '  pull_request:',
        '    types:',
        '      - opened',
        '      - synchronize',
        '      - reopened',
        'jobs:',
        '  check:',
        '    runs-on: ubuntu-latest',
        '',
      ].join('\n'),
    });
    const pushOnly = writeTree({
      '.github/workflows/ci.yml': ['on:', '  push:', '    branches:', '      - main', ''].join(
        '\n',
      ),
    });
    const problems = checkSourceRules(draft);
    expect(problems.some((problem) => problem.includes('ready_for_review'))).toBe(true);
    expect(problems.some((problem) => problem.includes('draft pull request'))).toBe(true);
    expect(problems.some((problem) => problem.includes('does not cancel'))).toBe(true);
    expect(checkSourceRules(pushOnly).some((problem) => problem.includes('draft'))).toBe(false);
  });
  test('rejects undefined returns, inline object types, const gaps, and bad hrefs', () => {
    const values = writeTree({
      'page.astro':
        '<a class="skip-link" href="#content"></a><a href="catalogo.html"></a><a href="#legacy"></a>\n',
      'sample.ts': [
        'type Pair = { left: number };',
        'const first = 1;',
        '',
        'const second = undefined;',
        'function read(): { value: number } {',
        '  return undefined;',
        '}',
        '',
      ].join('\n'),
    });
    const problems = checkSourceRules(values);
    expect(problems.some((problem) => problem.includes('returns undefined'))).toBe(true);
    expect(problems.some((problem) => problem.includes('assigns undefined'))).toBe(true);
    expect(problems.some((problem) => problem.includes('inline object type'))).toBe(true);
    expect(problems.some((problem) => problem.includes('blank line between const'))).toBe(true);
    expect(problems.some((problem) => problem.includes('relative href'))).toBe(true);
    expect(problems.some((problem) => problem.includes('hash href'))).toBe(true);
    expect(problems.filter((problem) => problem.includes('hash href')).length).toBe(1);
  });
  test('requires one blank line between CSS rules and keeps the formatter off CSS', () => {
    const tight = writeTree({
      'theme.css': '.one { color: var(--ink); }\n.two { color: var(--ink); }\n',
    });
    const wide = writeTree({
      'theme.css': '.one { color: var(--ink); }\n\n\n.two { color: var(--ink); }\n',
    });
    const nested = writeTree({
      'theme.css': '.one {\n\n  .two { color: var(--ink); }\n}\n',
    });
    const formatter = writeTree({
      '.oxfmtrc.json': '{ "ignorePatterns": ["dist"] }\n',
    });
    expect(checkSourceRules(tight).some((problem) => problem.includes('one blank line'))).toBe(
      true,
    );
    expect(checkSourceRules(wide).some((problem) => problem.includes('one blank line'))).toBe(true);
    expect(checkSourceRules(nested).some((problem) => problem.includes('one blank line'))).toBe(
      true,
    );
    expect(
      checkSourceRules(formatter).some((problem) => problem.includes('formatter change CSS')),
    ).toBe(true);
    const plain = writeTree({ '.oxfmtrc.json': '{}\n' });
    const quoted = writeTree({
      'theme.css': '.quote { content: "a\\\\b"; }\n/* note */\n.one { color: var(--ink); }\n',
    });
    const unclosed = writeTree({ 'theme.css': '.open { color: var(--ink);\n' });
    expect(
      checkSourceRules(plain).some((problem) => problem.includes('formatter change CSS')),
    ).toBe(true);
    expect(checkSourceRules(quoted).some((problem) => problem.includes('one blank line'))).toBe(
      false,
    );
    expect(checkSourceRules(unclosed).some((problem) => problem.includes('one blank line'))).toBe(
      true,
    );
  });
  test('rejects custom properties that are out of alphabetical order', () => {
    const root = writeTree({
      'source/client/main.css': ':root {\n  --b: 1;\n  --a: 2;\n}\n',
    });
    expect(checkSourceRules(root).some((problem) => problem.includes('custom properties'))).toBe(
      true,
    );
  });
  test('rejects custom property names that contain token', () => {
    const root = writeTree({
      'source/client/main.css': '@import "#source/client/styles/tokens.css";\n',
      'source/client/styles/tokens.css':
        ':root {\n  --color-text: #111;\n  --radius-token-1: 1rem;\n}\n',
    });
    expect(checkSourceRules(root).some((problem) => problem.includes("contain 'token'"))).toBe(
      true,
    );
  });
  test('rejects border-radius custom properties outside the --radius- prefix', () => {
    const root = writeTree({
      'source/client/main.css': '@import "#source/client/styles/tokens.css";\n',
      'source/client/styles/tokens.css': ':root {\n  --photo-radius-card: 1rem;\n}\n',
    });
    expect(checkSourceRules(root).some((problem) => problem.includes('prefix border-radius'))).toBe(
      true,
    );
  });
  test('rejects properties whose order does not change the result', () => {
    const root = writeTree({
      'source/client/main.css': 'body {\n  margin: 0;\n  color: red;\n}\n',
    });
    expect(checkSourceRules(root).some((problem) => problem.includes('safe alphabetical'))).toBe(
      true,
    );
  });
  test('keeps a longhand after the shorthand that sets it', () => {
    const root = writeTree({
      'source/client/main.css': 'body {\n  margin-top: 1rem;\n  margin: 0;\n}\n',
    });
    expect(checkSourceRules(root).some((problem) => problem.includes('safe alphabetical'))).toBe(
      false,
    );
  });
  test('allows switch defaults and rejects equality chains that should use a switch', () => {
    const root = writeTree({
      'sample.ts': [
        'function read(kind: string): string {',
        '  switch (kind) {',
        '    default:',
        '      return kind;',
        '  }',
        '}',
        'function choose(kind: string): string {',
        '  if (kind === "a") {',
        '    return "a";',
        '  } else if (kind === "b") {',
        '    return "b";',
        '  }',
        '  return "";',
        '}',
        'function paint(mode: string): string {',
        '  let label = "";',
        '  if (mode === "red") {',
        '    label = "warm";',
        '  }',
        '  if (mode === "blue") {',
        '    label = "cool";',
        '  }',
        '  return label;',
        '}',
        '',
      ].join('\n'),
    });
    const problems = checkSourceRules(root);
    expect(problems.some((problem) => problem.includes('uses default'))).toBe(false);
    expect(problems.some((problem) => problem.includes('instead of switch'))).toBe(true);
    expect(problems.some((problem) => problem.includes('separate if statements'))).toBe(true);
  });
  test('rejects a quantity named after its value or missing a unit', () => {
    const namedAfterValue = writeTree({
      'sample.ts': 'const numberThree = 3;\nconst three = 3;\nconst value3 = 3;\n',
    });
    const missingUnit = writeTree({
      'sample.ts': 'const toastDuration = 300;\nconst mobileBreakpoint = 390;\n',
    });
    const accepted = writeTree({
      'sample.ts': [
        'const TOAST_DURATION_IN_MILLISECONDS = 300;',
        'const CART_ANIMATION_DURATION_IN_MILLISECONDS = 460;',
        'const MAXIMUM_NAME_LENGTH = 40;',
        'const MOBILE_BREAKPOINT_IN_PIXELS = 390;',
        '',
      ].join('\n'),
    });
    const valueProblems = checkSourceRules(namedAfterValue);
    expect(valueProblems.some((problem) => problem.includes('numberThree'))).toBe(true);
    expect(valueProblems.some((problem) => problem.includes('three'))).toBe(true);
    expect(valueProblems.some((problem) => problem.includes('value3'))).toBe(true);
    const unitProblems = checkSourceRules(missingUnit);
    expect(unitProblems.some((problem) => problem.includes('toastDuration'))).toBe(true);
    expect(unitProblems.some((problem) => problem.includes('mobileBreakpoint'))).toBe(true);
    expect(checkSourceRules(accepted).filter((problem) => problem.includes('sample.ts'))).toEqual(
      [],
    );
  });
  test('allows base and variant classes but rejects state classes', () => {
    const classes = ['card', ['is', 'open'].join('-')].join(' ');
    const root = writeTree({
      'page.astro': `<div class="${classes}"></div>\n`,
    });
    expect(checkSourceRules(root).some((problem) => problem.includes('uses a state class'))).toBe(
      true,
    );
  });
  test('rejects a form field without a label', () => {
    const root = writeTree({
      'page.astro': '<label for="name">Name</label\n><input id="name" />\n<input id="email" />\n',
    });
    expect(
      checkSourceRules(root).filter((problem) => problem.includes('form field without a label')),
    ).toEqual([expect.stringContaining('<input id="email" />')]);
  });
  test('keeps one class and a state attribute', () => {
    const root = writeTree({
      'page.astro': '<div class="card" data-open=""></div>\n',
    });
    expect(checkSourceRules(root).some((problem) => problem.includes('more than one class'))).toBe(
      false,
    );
  });
  test('rejects an id that no label or aria attribute needs', () => {
    const lookup = ['getElementBy', 'Id'].join('');
    const root = writeTree({
      'page.astro': '<button id="cart-toggle" type="button"></button>\n',
      'shop.ts': `document.${lookup}("cart-toggle");\n`,
    });
    const problems = checkSourceRules(root);
    expect(problems.some((problem) => problem.includes('gives cart-toggle an id'))).toBe(true);
    expect(problems.some((problem) => problem.includes('uses getElementById'))).toBe(true);
  });
  test('keeps the skip link target and an aria reference', () => {
    const root = writeTree({
      'page.astro':
        '<main id="content"></main>\n<h2 id="cart-title"></h2>\n<div aria-labelledby="cart-title"></div>\n',
      'shop.ts': 'document.querySelector("[data-part=\'cart-toggle\']");\n',
    });
    const problems = checkSourceRules(root);
    expect(problems.some((problem) => problem.includes('gives'))).toBe(false);
    expect(problems.some((problem) => problem.includes('getElementById'))).toBe(false);
  });
  test('requires named small, medium, and large screen custom media', () => {
    const root = writeTree({
      'source/client/main.css': '@media (max-width: 45rem) { color: red; }\n',
    });
    expect(checkSourceRules(root).some((problem) => problem.includes('--small-screen'))).toBe(true);
  });
  test('requires a boolean name to use an approved prefix', () => {
    const root = writeTree({
      'sample.ts': 'let ready = false;\n',
    });
    const samplePath = join(root, 'sample.ts');
    expect(checkSourceRules(root)).toContain(booleanPrefixViolationMessage(samplePath, 'ready'));
  });
  test('requires a blank line between consecutive top-level functions', () => {
    const root = writeTree({
      'sample.ts': 'function read() { return 1; }\nfunction write() { return 2; }\n',
    });
    expect(checkSourceRules(root).some((problem) => problem.includes('blank line between'))).toBe(
      true,
    );
  });
  test('rejects shortened initialize names and time units without a millisecond suffix', () => {
    const abbreviatedInitialize = ['i', 'n', 'i', 't'].join('');
    const starter = `${abbreviatedInitialize}Cart`;
    const root = writeTree({
      'sample.ts': [`function ${starter}() { return null; }`, 'const toastDelay = 300;', ''].join(
        '\n',
      ),
    });
    const problems = checkSourceRules(root);
    expect(
      problems.some(
        (problem) => problem.includes('abbreviation') && problem.includes(abbreviatedInitialize),
      ),
    ).toBe(true);
    expect(problems.some((problem) => problem.includes('toastDelay'))).toBe(true);
  });
});
