import { isOxlintConfigFile } from "#source/checks/file-kinds.ts";
import { formatList } from "#source/checks/format-list.ts";

const commentMarkerLength = 2;
const recommendedCategories = ["correctness", "pedantic", "perf", "style", "suspicious"];
const requiredPlugins = ["import", "jest", "oxc", "typescript", "unicorn", "vitest"];
export const OXLINT_IGNORED_MAGIC_NUMBERS = [-1, 0, 1] as const;

export function oxlintIgnoredMagicNumberListMessage(): string {
  const labels = OXLINT_IGNORED_MAGIC_NUMBERS.map((value) => String(value));
  return `no-magic-numbers ignore list must be ${formatList(labels)}`;
}

type JsonRecord = Record<string, unknown>;

export function oxlintConfigProblems(filePath: string, text: string): readonly string[] {
  if (!isOxlintConfigFile(filePath)) {
    return [];
  }
  const config = parsedConfig(text);
  if (config == null) {
    return [`${filePath} oxlint config is not valid JSON`];
  }
  const problems = [
    ...categoryProblems(config["categories"]),
    ...pluginProblems(config["plugins"]),
    ...magicNumberProblems(config["rules"]),
    ...disabledRuleProblems(text, config["rules"]),
  ];
  return problems.map((problem) => `${filePath} ${problem}`);
}

export function stripJsonComments(text: string): string {
  let result = "";
  let isInString = false;
  let hasEscaped = false;
  let index = 0;
  while (index < text.length) {
    const current = text[index] ?? "";
    const next = text[index + 1] ?? "";
    if (isInString) {
      result += current;
      if (hasEscaped) {
        hasEscaped = false;
        index += 1;
        continue;
      }
      switch (current) {
        case "\\": {
          hasEscaped = true;
          break;
        }
        case '"': {
          isInString = false;
          break;
        }
      }
      index += 1;
      continue;
    }
    if (current === '"') {
      isInString = true;
      result += current;
      index += 1;
      continue;
    }
    if (current === "/" && next === "/") {
      index += commentMarkerLength;
      while (index < text.length && text[index] !== "\n") {
        index += 1;
      }
      continue;
    }
    if (current === "/" && next === "*") {
      index += commentMarkerLength;
      while (index < text.length && !(text[index] === "*" && text[index + 1] === "/")) {
        index += 1;
      }
      index += commentMarkerLength;
      continue;
    }
    result += current;
    index += 1;
  }
  return result;
}

function parsedConfig(text: string): JsonRecord | null {
  try {
    const value: unknown = JSON.parse(stripJsonComments(text));
    if (!isRecord(value)) {
      return null;
    }
    return value;
  } catch {
    return null;
  }
}

function categoryProblems(categories: unknown): readonly string[] {
  if (!isRecord(categories)) {
    return ["recommended categories are missing"];
  }
  const problems: string[] = [];
  for (const category of recommendedCategories) {
    if (categories[category] !== "error") {
      problems.push(`category ${category} is not error`);
    }
  }
  return problems;
}

function pluginProblems(plugins: unknown): readonly string[] {
  if (!Array.isArray(plugins)) {
    return ["required plugins are missing"];
  }
  const problems: string[] = [];
  for (const plugin of requiredPlugins) {
    if (!plugins.includes(plugin)) {
      problems.push(`plugin ${plugin} is off`);
    }
  }
  return problems;
}

function magicNumberProblems(rules: unknown): readonly string[] {
  if (!isRecord(rules)) {
    return ["no-magic-numbers is not an error"];
  }
  const rule = rules["no-magic-numbers"];
  if (!Array.isArray(rule) || rule[0] !== "error") {
    return ["no-magic-numbers is not an error"];
  }
  const options: unknown = rule[1];
  if (!isRecord(options)) {
    return ["no-magic-numbers is missing its options"];
  }
  const problems: string[] = [];
  if (options["detectObjects"] !== false) {
    problems.push("no-magic-numbers must allow object values");
  }
  if (options["ignoreArrayIndexes"] !== true) {
    problems.push("no-magic-numbers does not ignore array indexes");
  }
  if (options["ignoreEnums"] !== true) {
    problems.push("no-magic-numbers does not ignore enums");
  }
  if (options["ignoreDefaultValues"] !== true) {
    problems.push("no-magic-numbers does not ignore default values");
  }
  if (options["ignoreClassFieldInitialValues"] !== true) {
    problems.push("no-magic-numbers does not ignore class field initial values");
  }
  if (options["ignoreNumericLiteralTypes"] !== true) {
    problems.push("no-magic-numbers does not ignore numeric literal types");
  }
  if (options["ignoreReadonlyClassProperties"] !== true) {
    problems.push("no-magic-numbers does not ignore readonly class properties");
  }
  if (options["ignoreTypeIndexes"] !== true) {
    problems.push("no-magic-numbers does not ignore type indexes");
  }
  const ignore = options["ignore"];
  if (!Array.isArray(ignore) || !sameNumbers(ignore, [...OXLINT_IGNORED_MAGIC_NUMBERS])) {
    problems.push(oxlintIgnoredMagicNumberListMessage());
  }
  for (const key of Object.keys(options)) {
    if (extraIgnore(key, options[key])) {
      problems.push(`no-magic-numbers enables ${key}`);
    }
  }
  return problems;
}

function extraIgnore(key: string, value: unknown): boolean {
  if (!key.startsWith("ignore") || key === "ignore") {
    return false;
  }
  if (
    key === "ignoreArrayIndexes" ||
    key === "ignoreEnums" ||
    key === "ignoreDefaultValues" ||
    key === "ignoreClassFieldInitialValues" ||
    key === "ignoreNumericLiteralTypes" ||
    key === "ignoreReadonlyClassProperties" ||
    key === "ignoreTypeIndexes"
  ) {
    return false;
  }
  return value === true;
}

function sameNumbers(values: readonly unknown[], expected: readonly number[]): boolean {
  if (values.length !== expected.length) {
    return false;
  }
  const actual = [...values].sort((left, right) => Number(left) - Number(right));
  for (let index = 0; index < expected.length; index += 1) {
    if (actual[index] !== expected[index]) {
      return false;
    }
  }
  return true;
}

function disabledRuleProblems(text: string, rules: unknown): readonly string[] {
  if (!isRecord(rules)) {
    return [];
  }
  const justified = justifiedOffRules(text);
  const problems: string[] = [];
  for (const [name, value] of Object.entries(rules)) {
    if (isOff(value) && !justified.has(name)) {
      problems.push(`rule ${name} is off without a justification comment`);
    }
  }
  return problems;
}

function justifiedOffRules(text: string): ReadonlySet<string> {
  const justified = new Set<string>();
  let isPending = false;
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.length === 0) {
      continue;
    }
    if (isComment(trimmed)) {
      if (trimmed.includes("because")) {
        isPending = true;
      }
      continue;
    }
    const matched = /^"([^"]+)"\s*:/u.exec(trimmed);
    if (matched && (isPending || trimmed.includes("because")) && isOffText(trimmed)) {
      justified.add(matched[1] ?? "");
    }
    isPending = false;
  }
  return justified;
}

function isComment(trimmed: string): boolean {
  return trimmed.startsWith("//") || trimmed.startsWith("/*") || trimmed.startsWith("*");
}

function isOff(value: unknown): boolean {
  if (value === "off") {
    return true;
  }
  return Array.isArray(value) && value[0] === "off";
}

function isOffText(trimmed: string): boolean {
  return /"off"/u.test(trimmed);
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value != null && !Array.isArray(value);
}
