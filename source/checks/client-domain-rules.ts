import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { listFiles } from '#source/checks/files';

export enum ExportKind {
  LOGIC = 'logic',
  VALUE = 'value',
}

const CLIENT_FOLDER = 'source/client/';
const DOMAIN_PREFIX = '#source/domain/';
const domainFunctionMigration: Readonly<Record<string, readonly string[]>> = {
  'source/client/activity.ts': ['pipelineColumnNamed'],
  'source/client/copy.ts': ['isDealAssumption'],
  'source/client/features/bids/bid-cards.tsx': ['calendarDateOf', 'isAboveCeiling'],
  'source/client/features/bids/bid-lot.tsx': ['calendarDateOf', 'isAboveCeiling'],
  'source/client/features/bids/bid-row-actions.tsx': ['nextStatuses'],
  'source/client/features/bids/bids-screen.tsx': ['isAboveCeiling'],
  'source/client/features/common/new-lot-form.tsx': [
    'isLinkLocked',
    'lockedLotFields',
    'stateCodes',
  ],
  'source/client/features/lot/after-auction-panel.tsx': ['resaleChecklist'],
  'source/client/features/lot/bids-panel.tsx': ['isAboveCeiling', 'nextStatuses'],
  'source/client/features/lot/checklist-panel.tsx': ['checklist'],
  'source/client/features/lot/comparables-panel.tsx': ['auctionDateOf', 'pricePerSquareMeter'],
  'source/client/features/lot/cost-sheet.tsx': ['isRateKind'],
  'source/client/features/lot/deal-panel.tsx': ['typedShareGap'],
  'source/client/features/lot/debts-panel.tsx': [
    'debtLikelihood',
    'debtPeriod',
    'debtTotalInCents',
  ],
  'source/client/features/lot/lot-facts.tsx': ['calendarDateOf'],
  'source/client/features/lot/move-panel.tsx': ['pipelineColumns'],
  'source/client/features/lot/record-reading-panel.tsx': ['recordFlags', 'recordRiskLevel'],
  'source/client/features/lot/results-panel.tsx': ['annualizedReturn', 'caseSettings'],
  'source/client/features/lot/reviews-panel.tsx': [
    'allReviewSubjects',
    'professionFor',
    'reviewSubjects',
  ],
  'source/client/features/lot/sale-terms-panel.tsx': ['emptySaleTerms', 'saleTermsChanges'],
  'source/client/features/lot/tasks-panel.tsx': ['taskEffects'],
  'source/client/features/lot/verdict-panel.tsx': ['isWellAboveNeighborhood'],
  'source/client/features/lots/lot-filters.tsx': ['pipelineColumns', 'stateCodes'],
  'source/client/features/pipeline/card-drag.ts': ['pipelineColumns'],
  'source/client/features/pipeline/pipeline-lanes.tsx': ['pipelineColumns'],
  'source/client/features/pipeline/pipeline-moves.ts': ['manualMoveProblem'],
  'source/client/features/pipeline/triage-rules.tsx': ['pipelineColumns'],
  'source/client/verdict-summary.ts': ['caseSettings', 'losesInPessimisticCase'],
};

export function clientDomainProblems(
  root: string,
  migration: Readonly<Record<string, readonly string[]>> = domainFunctionMigration,
): readonly string[] {
  const problems: string[] = [];
  const exportedKinds = new Map<string, ReadonlyMap<string, ExportKind>>();
  for (const filePath of listFiles(root)) {
    const relativePath = filePath.slice(root.length + 1).replaceAll('\\', '/');
    if (!relativePath.startsWith(CLIENT_FOLDER) || !/\.tsx?$/u.test(relativePath)) {
      continue;
    }
    const allowed = new Set(migration[relativePath]);
    const used = new Set<string>();
    for (const { moduleName, name } of domainValueImports(
      relativePath,
      readFileSync(filePath, 'utf8'),
    )) {
      const kinds = exportedKinds.get(moduleName) ?? domainExports(root, moduleName);
      exportedKinds.set(moduleName, kinds);
      if (!isLogic(kinds.get(name))) {
        continue;
      }
      used.add(name);
      if (!allowed.has(name)) {
        problems.push(
          `${relativePath} calls the domain rule ${name}; have the API send its result (D-95)`,
        );
      }
    }
    for (const name of allowed) {
      if (!used.has(name)) {
        problems.push(
          `${relativePath} no longer calls ${name}; take it off the client domain migration list`,
        );
      }
    }
  }
  return problems;
}

export function missingMigrationFiles(
  root: string,
  migration: Readonly<Record<string, readonly string[]>> = domainFunctionMigration,
): readonly string[] {
  return Object.keys(migration)
    .filter((listed) => !existsSync(join(root, listed)))
    .map((listed) => `${listed} does not exist; take it off the client domain migration list`);
}

function domainValueImports(filePath: string, text: string): readonly DomainImport[] {
  const source = ts.createSourceFile(filePath, text, ts.ScriptTarget.Latest, true);
  const imports: DomainImport[] = [];
  for (const statement of source.statements) {
    if (
      !ts.isImportDeclaration(statement) ||
      !ts.isStringLiteral(statement.moduleSpecifier) ||
      !statement.moduleSpecifier.text.startsWith(DOMAIN_PREFIX) ||
      statement.importClause == null ||
      statement.importClause.isTypeOnly
    ) {
      continue;
    }
    const moduleName = statement.moduleSpecifier.text.slice(DOMAIN_PREFIX.length);
    const { namedBindings } = statement.importClause;
    if (namedBindings == null || !ts.isNamedImports(namedBindings)) {
      continue;
    }
    for (const element of namedBindings.elements) {
      if (!element.isTypeOnly) {
        imports.push({ moduleName, name: (element.propertyName ?? element.name).text });
      }
    }
  }
  return imports;
}

export function exportKinds(text: string): ReadonlyMap<string, ExportKind> {
  const source = ts.createSourceFile('domain.ts', text, ts.ScriptTarget.Latest, true);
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
    if (ts.isIdentifier(declaration.name)) {
      kinds.set(declaration.name.text, kindOfValue(declaration.initializer));
    }
  }
  return kinds;
}

function kindOfValue(initializer: ts.Expression | undefined): ExportKind {
  if (initializer == null) {
    return ExportKind.LOGIC;
  }
  const value = ts.isAsExpression(initializer) ? initializer.expression : initializer;
  return ts.isArrayLiteralExpression(value) ||
    ts.isObjectLiteralExpression(value) ||
    ts.isStringLiteral(value) ||
    ts.isNumericLiteral(value)
    ? ExportKind.VALUE
    : ExportKind.LOGIC;
}

function domainExports(root: string, moduleName: string): ReadonlyMap<string, ExportKind> {
  const path = join(root, 'source', 'domain', `${moduleName}.ts`);
  return existsSync(path) ? exportKinds(readFileSync(path, 'utf8')) : new Map();
}

type DomainImport = {
  moduleName: string;
  name: string;
};
