import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { isTypeScriptSourceFile, parsedScript } from '#source/checks/file-kinds';
import { listFiles, relativePathOf } from '#source/checks/files';

export enum ExportKind {
  LOGIC = 'logic',
  VALUE = 'value',
}

const CLIENT_FOLDER = 'source/client/';
const DOMAIN_PREFIX = '#source/domain/';
const fixedValueKinds: ReadonlySet<ts.SyntaxKind> = new Set([
  ts.SyntaxKind.ArrayLiteralExpression,
  ts.SyntaxKind.NumericLiteral,
  ts.SyntaxKind.ObjectLiteralExpression,
  ts.SyntaxKind.StringLiteral,
]);

export function clientDomainProblems(root: string): ReadonlyArray<string> {
  const problems: string[] = [];
  const exportedKinds = new Map<string, ReadonlyMap<string, ExportKind>>();
  for (const filePath of listFiles(root)) {
    const relativePath = relativePathOf(root, filePath);
    if (!relativePath.startsWith(CLIENT_FOLDER) || !isTypeScriptSourceFile(relativePath)) {
      continue;
    }
    for (const { moduleName, name } of domainValueImports(
      filePath,
      readFileSync(filePath, 'utf8'),
    )) {
      const kinds = exportedKinds.get(moduleName) ?? domainExports(root, moduleName);
      exportedKinds.set(moduleName, kinds);
      if (!isLogic(kinds.get(name))) {
        continue;
      }
      problems.push(`${relativePath} calls the domain rule ${name}; have the API send its result`);
    }
  }
  return problems;
}

function domainValueImports(filePath: string, text: string): ReadonlyArray<DomainImport> {
  const source = parsedScript(filePath, text);
  const imports: DomainImport[] = [];
  for (const statement of source.statements) {
    const moduleName = domainModuleOf(statement);
    if (moduleName == null) {
      continue;
    }
    imports.push(...importedValues(statement).map((name) => ({ moduleName, name })));
  }
  return imports;
}

function domainModuleOf(statement: ts.Statement): string | null {
  if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) {
    return null;
  }
  const { text } = statement.moduleSpecifier;
  return text.startsWith(DOMAIN_PREFIX) ? text.slice(DOMAIN_PREFIX.length) : null;
}

function importedValues(statement: ts.Statement): ReadonlyArray<string> {
  const clause = ts.isImportDeclaration(statement) ? statement.importClause : null;
  const bindings = clause?.namedBindings;
  const isTypeImport = clause?.phaseModifier === ts.SyntaxKind.TypeKeyword;
  if (isTypeImport || bindings == null || !ts.isNamedImports(bindings)) {
    return [];
  }
  const names: string[] = [];
  for (const element of bindings.elements) {
    if (element.isTypeOnly) {
      continue;
    }
    names.push((element.propertyName ?? element.name).text);
  }
  return names;
}

export function exportKinds(text: string): ReadonlyMap<string, ExportKind> {
  const source = parsedScript('domain.ts', text);
  const kinds = new Map<string, ExportKind>();
  for (const statement of source.statements) {
    const isExported =
      ts.canHaveModifiers(statement) &&
      (ts.getModifiers(statement) ?? []).some(
        (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
      );
    if (!isExported) {
      continue;
    }
    if (ts.isEnumDeclaration(statement)) {
      kinds.set(statement.name.text, ExportKind.VALUE);
      continue;
    }
    if (ts.isFunctionDeclaration(statement) && statement.name != null) {
      kinds.set(statement.name.text, ExportKind.LOGIC);
      continue;
    }
    if (ts.isVariableStatement(statement)) {
      for (const [name, kind] of variableKinds(statement)) {
        kinds.set(name, kind);
      }
    }
  }
  return kinds;
}

function isLogic(kind: ExportKind | undefined): boolean {
  switch (kind) {
    case ExportKind.LOGIC:
      return true;
    case ExportKind.VALUE:
    case undefined:
      return false;
  }
}

function variableKinds(statement: ts.VariableStatement): ReadonlyMap<string, ExportKind> {
  const kinds = new Map<string, ExportKind>();
  for (const declaration of statement.declarationList.declarations) {
    if (!ts.isIdentifier(declaration.name)) {
      continue;
    }
    kinds.set(declaration.name.text, kindOfValue(declaration.initializer));
  }
  return kinds;
}

function kindOfValue(initializer: ts.Expression | undefined): ExportKind {
  if (initializer == null) {
    return ExportKind.LOGIC;
  }
  return isFixedValue(withoutAssertions(initializer)) ? ExportKind.VALUE : ExportKind.LOGIC;
}

function isFixedValue(value: ts.Expression): boolean {
  const isSet = ts.isNewExpression(value) && value.expression.getText() === 'Set';
  return isSet || fixedValueKinds.has(value.kind);
}

function withoutAssertions(value: ts.Expression): ts.Expression {
  return ts.isAsExpression(value) || ts.isSatisfiesExpression(value)
    ? withoutAssertions(value.expression)
    : value;
}

function domainExports(root: string, moduleName: string): ReadonlyMap<string, ExportKind> {
  const path = join(root, 'source', 'domain', `${moduleName}.ts`);
  return existsSync(path) ? exportKinds(readFileSync(path, 'utf8')) : new Map();
}

type DomainImport = { moduleName: string; name: string };
