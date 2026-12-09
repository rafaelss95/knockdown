import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import {
  oxlintConfigProblems,
  oxlintIgnoredMagicNumberListMessage,
} from "#source/checks/oxlint-rules.ts";
import { repositoryRoot } from "#tests/repository-root.ts";

const magic =
  '"no-magic-numbers": ["error", { "detectObjects": false, "ignore": [-1, 0, 1], "ignoreArrayIndexes": true, "ignoreEnums": true, "ignoreDefaultValues": true, "ignoreClassFieldInitialValues": true, "ignoreNumericLiteralTypes": true, "ignoreReadonlyClassProperties": true, "ignoreTypeIndexes": true }]';

function config(
  rules: string,
  plugins = '["import", "jest", "oxc", "typescript", "unicorn", "vitest"]',
): string {
  return [
    "{",
    '  "categories": { "correctness": "error", "pedantic": "error", "perf": "error", "style": "error", "suspicious": "error" },',
    `  "plugins": ${plugins},`,
    '  "rules": {',
    `    ${rules}`,
    "  },",
    '  "note": "https://example.test/a//b \\"kept\\""',
    "}",
  ].join("\n");
}

const valid = config(
  `${magic},\n    "one-var": "off" // because each const stays its own declaration`,
);

test("the repository oxlint config keeps the recommended rules", () => {
  const path = join(repositoryRoot(), ".oxlintrc.json");
  expect(oxlintConfigProblems(path, readFileSync(path, "utf8"))).toEqual([]);
});

test("another file is ignored", () => {
  expect(oxlintConfigProblems("package.json", valid)).toEqual([]);
});

test("invalid json fails", () => {
  expect(oxlintConfigProblems("sample.oxlintrc.json", "{")).toEqual([
    "sample.oxlintrc.json oxlint config is not valid JSON",
  ]);
  expect(oxlintConfigProblems("sample.oxlintrc.json", "[]")).toEqual([
    "sample.oxlintrc.json oxlint config is not valid JSON",
  ]);
});

test("a recommended category that is not error fails", () => {
  const text = valid.replace('"suspicious": "error"', '"suspicious": "warn"');
  expect(joined(text)).toContain("category suspicious is not error");
});

test("missing categories fail", () => {
  const text = valid.replace(/"categories": \{[^}]*\},/u, "");
  expect(joined(text)).toContain("recommended categories are missing");
});

test("a missing plugin fails", () => {
  expect(joined(config(magic, '["import", "oxc", "typescript", "unicorn", "vitest"]'))).toContain(
    "plugin jest is off",
  );
  expect(joined(config(magic, '"vitest"'))).toContain("required plugins are missing");
});

test("a rule set to off without a justification fails", () => {
  expect(joined(config(`${magic}, "curly": "off"`))).toContain(
    "rule curly is off without a justification comment",
  );
});

test("a justified off rule is accepted", () => {
  expect(oxlintConfigProblems("sample.oxlintrc.json", valid)).toEqual([]);
  const block = config(
    `${magic},\n    /* because each const stays its own declaration */\n    "one-var": "off"`,
  );
  expect(oxlintConfigProblems("sample.oxlintrc.json", block)).toEqual([]);
  const listed = config(
    `${magic},\n    // because each const stays its own declaration\n    "one-var": ["off"]`,
  );
  expect(oxlintConfigProblems("sample.oxlintrc.json", listed)).toEqual([]);
});

test("an extra ignored magic number fails", () => {
  const text = config(magic.replace('"ignore": [-1, 0, 1]', '"ignore": [-1, 0, 1, 2]'));
  expect(joined(text)).toContain(oxlintIgnoredMagicNumberListMessage());
});

test("magic number options stay strict", () => {
  expect(
    joined(config(magic.replace('"detectObjects": false', '"detectObjects": true'))),
  ).toContain("must allow object values");
  expect(
    joined(config(magic.replace('"ignoreArrayIndexes": true', '"ignoreArrayIndexes": false'))),
  ).toContain("does not ignore array indexes");
  expect(joined(config(magic.replace('"ignoreEnums": true', '"ignoreEnums": false')))).toContain(
    "does not ignore enums",
  );
  expect(
    joined(
      config(
        magic.replace('"ignoreNumericLiteralTypes": true', '"ignoreNumericLiteralTypes": false'),
      ),
    ),
  ).toContain("does not ignore numeric literal types");
  expect(
    joined(config(magic.replace('"ignoreTypeIndexes": true', '"ignoreTypeIndexes": false'))),
  ).toContain("does not ignore type indexes");
  const extra = config(
    magic.replace('"ignoreEnums": true', '"ignoreUnexpectedValues": true, "ignoreEnums": true'),
  );
  expect(joined(extra)).toContain("no-magic-numbers enables ignoreUnexpectedValues");
});

test("turning no-magic-numbers off fails", () => {
  expect(joined(config('"no-magic-numbers": "off" // because not really'))).toContain(
    "no-magic-numbers is not an error",
  );
  expect(joined(config('"no-magic-numbers": ["error"]'))).toContain(
    "no-magic-numbers is missing its options",
  );
  expect(joined(config(""))).toContain("no-magic-numbers is not an error");
});

function joined(text: string): string {
  return oxlintConfigProblems("sample.oxlintrc.json", text).join("\n");
}
