import { expect, test } from 'vitest';
import { checkSourceRules } from '#source/checks/source-rules';
import { writeTree } from '#tests/temporary-files';

test('rejects custom property names that contain token', () => {
  const root = writeTree({
    'source/client/main.css': '@import "#source/client/styles/tokens.css";\n',
    'source/client/styles/tokens.css':
      ':root {\n  --color-text: #111;\n  --radius-token-1: 1rem;\n}\n',
  });
  expect(checkSourceRules(root).some((problem) => problem.includes("contain 'token'"))).toBe(true);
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
