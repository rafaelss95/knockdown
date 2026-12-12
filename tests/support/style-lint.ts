import { join } from 'node:path';
import stylelint from 'stylelint';
import { styleConfig } from '#source/checks/stylelint/style-config';
import { repositoryRoot } from '#tests/repository-root';

const SAMPLE_SHEET = join('source', 'client', 'design-system', 'sample.css');

export async function fixedStyle(code: string): Promise<string> {
  const outcome = await lintStyle(code, SAMPLE_SHEET, true);
  return outcome.code ?? code;
}

async function styleWarnings(
  code: string,
  sheet: string = SAMPLE_SHEET,
): Promise<readonly StyleWarning[]> {
  const outcome = await lintStyle(code, sheet, false);
  return outcome.results.flatMap((result) =>
    result.warnings.map((warning) => ({
      line: warning.line,
      rule: warning.rule,
      text: warning.text,
    })),
  );
}

export async function ruleMessages(code: string, rule: string): Promise<readonly string[]> {
  const warnings = await styleWarnings(code);
  return warnings.flatMap((warning) => (warning.rule === rule ? [warning.text] : []));
}

export async function styleRulesBroken(code: string, sheet?: string): Promise<readonly string[]> {
  const warnings = await styleWarnings(code, sheet);
  return [...new Set(warnings.map((warning) => warning.rule))].toSorted();
}

function lintStyle(
  code: string,
  sheet: string,
  shouldFix: boolean,
): Promise<stylelint.LinterResult> {
  const root = repositoryRoot();
  return stylelint.lint({
    code,
    codeFilename: join(root, sheet),
    config: styleConfig(),
    configBasedir: root,
    cwd: root,
    fix: shouldFix,
  });
}

type StyleWarning = { readonly line: number; readonly rule: string; readonly text: string };
