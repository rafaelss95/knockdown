import { describe, expect, test } from 'vitest';
import { selectorIsAnchored } from '#source/checks/stylelint/selector-rule';
import { fixedStyle, ruleMessages, styleRulesBroken } from '#tests/support/style-lint';

describe('knockdown style rules', () => {
  test('rejects comments and removes them on fix', async () => {
    const sheet = '/* note */\n.card {\n  color: var(--color-text);\n}\n';
    await expect(styleRulesBroken(sheet)).resolves.toContain('knockdown/comment-free');
    await expect(fixedStyle(sheet)).resolves.not.toContain('note');
  });
  test('anchors every compound on a class, an attribute, or a state', async () => {
    expect(selectorIsAnchored('.card:hover, .card > .title, .card:not(.hidden)')).toBe(true);
    expect(selectorIsAnchored('.card::before, [data-open], :root, &:hover')).toBe(true);
    expect(selectorIsAnchored('*, *::before, *::after')).toBe(true);
    expect(selectorIsAnchored('::placeholder')).toBe(false);
    expect(selectorIsAnchored(':nth-child(2)')).toBe(false);
    expect(selectorIsAnchored('.card :is(#menu)')).toBe(false);
    expect(selectorIsAnchored('.card:not(')).toBe(false);
    expect(selectorIsAnchored('.')).toBe(false);
    expect(selectorIsAnchored('.parent > &, .card:is(.open, .wide), .card:where(.open)')).toBe(
      true,
    );
    expect(selectorIsAnchored('.card:has(.title), .card:nth-child(2), .card:is(.a:not(.b))')).toBe(
      true,
    );
    for (const broken of ['.card[data-open', '.card:', '.card:is(.card', '']) {
      expect(selectorIsAnchored(broken)).toBe(false);
    }
    const sheet = ':first-child {\n  color: var(--color-text);\n}\n';
    await expect(styleRulesBroken(sheet)).resolves.toContain('knockdown/selector-anchor');
    const keyframes = '@keyframes rise {\n  from {\n    opacity: 0;\n  }\n}\n';
    await expect(styleRulesBroken(keyframes)).resolves.toEqual([]);
  });
  test('writes borders with rem, a line style, and a color variable', async () => {
    const valid =
      '.card {\n  border: 0.0625rem solid var(--color-line);\n  border-radius: 50%;\n}\n';
    await expect(styleRulesBroken(valid)).resolves.toEqual([]);
    for (const value of ['thick solid var(--color-line)', '0.0625rem solid tomato']) {
      const sheet = `.card {\n  border: ${value};\n}\n`;
      await expect(styleRulesBroken(sheet)).resolves.toContain('knockdown/border-value');
    }
  });
  test('keeps one font per sheet', async () => {
    const sheet = [
      '.card {\n  font-family: var(--font-text);\n}\n',
      '.title {\n  font-family: var(--font-display);\n}\n',
    ].join('\n');
    await expect(styleRulesBroken(sheet)).resolves.toContain('knockdown/single-font-family');
  });
  test('asks every clickable style for a press', async () => {
    const sheet = [
      '.chip {\n  cursor: pointer;\n}\n',
      '.check::after {\n  cursor: pointer;\n}\n',
      '.check:active > .check-box {\n  opacity: 0.9;\n}\n',
      '.button {\n  cursor: pointer;\n}\n',
      '.button:active {\n  opacity: 0.9;\n}\n',
      '@media (--small-screen) {\n  .tab {\n    cursor: pointer;\n  }\n}\n',
    ].join('\n');
    await expect(ruleMessages(sheet, 'knockdown/press-feedback')).resolves.toEqual([
      expect.stringContaining('.chip'),
      expect.stringContaining('.tab'),
    ]);
  });
  test('sorts properties alphabetically and keeps shorthands ahead of longhands', async () => {
    const sheet = [
      '.card {',
      '  z-index: 1;',
      '  --tone: 1;',
      '  display: flex;',
      '  margin: 1rem;',
      '  margin-top: 2rem;',
      '  --accent: 2;',
      '  align-items: center;',
      '}',
      '',
    ].join('\n');
    await expect(styleRulesBroken(sheet)).resolves.toContain('knockdown/property-order');
    const fixed = await fixedStyle(sheet);
    expect(fixed).toBe(
      [
        '.card {',
        '  --accent: 2;',
        '  --tone: 1;',
        '  align-items: center;',
        '  display: flex;',
        '  margin: 1rem;',
        '  z-index: 1;',
        '  margin-top: 2rem;',
        '}',
        '',
      ].join('\n'),
    );
    await expect(styleRulesBroken(fixed)).resolves.toEqual([]);
  });
  test('keeps one blank line between blocks and starts each block on its own line', async () => {
    const crowded = '.one {\n  opacity: 1;\n}\n\n\n.two {\n  opacity: 1;\n}\n';
    await expect(styleRulesBroken(crowded)).resolves.toContain('knockdown/blank-lines');
    await expect(fixedStyle(crowded)).resolves.toBe(
      '.one {\n  opacity: 1;\n}\n\n.two {\n  opacity: 1;\n}\n',
    );
    const trailing = '.one {\n  opacity: 1;\n\n\n}\n';
    await expect(fixedStyle(trailing)).resolves.toBe('.one {\n  opacity: 1;\n\n}\n');
    const glued =
      '@media print {\n  .one {\n    opacity: 1;\n  } .two {\n    opacity: 1;\n  }\n}\n';
    await expect(styleRulesBroken(glued)).resolves.toContain('knockdown/blank-lines');
    const listed = '@import "#source/a.css";\n@import "#source/b.css";\n';
    await expect(styleRulesBroken(listed)).resolves.toEqual([]);
    const spread = '@import "#source/a.css";\n\n@import "#source/b.css";\n';
    await expect(styleRulesBroken(spread)).resolves.toEqual(['at-rule-empty-line-before']);
    const statement = '@import "#source/a.css";\n.one {\n  opacity: 1;\n}\n';
    await expect(styleRulesBroken(statement)).resolves.toEqual(['rule-empty-line-before']);
  });
  test('writes strings with double quotes', async () => {
    const sheet = "@import '#source/a.css';\n\n.card[data-look='plain'] {\n  content: 'x';\n}\n";
    await expect(styleRulesBroken(sheet)).resolves.toEqual(['knockdown/string-quotes']);
    await expect(fixedStyle(sheet)).resolves.toBe(
      '@import "#source/a.css";\n\n.card[data-look="plain"] {\n  content: "x";\n}\n',
    );
  });
  test('stills every transition and animation under reduced motion in the same sheet', async () => {
    const moving = [
      '.card {\n  animation: var(--motion-rise) rise;\n  transition: opacity var(--motion-fade);\n}\n',
      '.idle {\n  transition: none;\n}\n',
    ].join('\n');
    await expect(ruleMessages(moving, 'knockdown/reduced-motion')).resolves.toEqual([
      expect.stringContaining('animation: none on .card'),
      expect.stringContaining('transition: none on .card'),
    ]);
    const stilled = [
      moving,
      '@media (prefers-reduced-motion: reduce) {',
      '  .card {',
      '    animation: none;',
      '    transition: none;',
      '  }',
      '}',
      '',
    ].join('\n');
    await expect(styleRulesBroken(stilled)).resolves.toEqual([]);
  });
});
