import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { isTsxFile, parsedScript } from '#source/checks/file-kinds';
import { listFiles, relativePathOf } from '#source/checks/files';

const FEATURES_FOLDER = 'source/client/features/';
const routedDialogTags = new Set(['Dialog', 'FormDialog', 'Sheet']);
export const eagerDialogPaths = [
  'source/client/features/bids/bid-row-actions.tsx',
  'source/client/features/funnel/discarded-lots.tsx',
  'source/client/features/funnel/reason-dialog.tsx',
  'source/client/features/funnel/triage-rules.tsx',
  'source/client/features/groups/groups-screen.tsx',
  'source/client/features/groups/join-dialog.tsx',
  'source/client/features/imports/imports-screen.tsx',
  'source/client/features/lot/bids-panel.tsx',
  'source/client/features/lot/checklist-panel.tsx',
  'source/client/features/lot/comparables-panel.tsx',
  'source/client/features/lot/cost-sheet.tsx',
  'source/client/features/lot/deal-panel.tsx',
  'source/client/features/lot/debts-panel.tsx',
  'source/client/features/lot/dossier-layout.tsx',
  'source/client/features/lot/lot-facts.tsx',
  'source/client/features/lot/record-reading-panel.tsx',
  'source/client/features/lot/reviews-panel.tsx',
  'source/client/features/lot/sale-terms-panel.tsx',
  'source/client/features/lot/scenario-form.tsx',
  'source/client/features/lots/lot-filters.tsx',
  'source/client/features/lots/my-searches.tsx',
  'source/client/features/members/assumptions-panel.tsx',
  'source/client/features/members/members-panel.tsx',
] as const satisfies ReadonlyArray<string>;

export function lazyDialogProblems(
  root: string,
  migrationPaths: ReadonlyArray<string> = eagerDialogPaths,
): ReadonlyArray<string> {
  const eagerByPath = eagerDialogFiles(root);
  const problems: string[] = [];
  for (const [relativePath, eagerNames] of eagerByPath) {
    if (migrationPaths.includes(relativePath)) {
      continue;
    }
    for (const name of eagerNames) {
      problems.push(
        `${relativePath} renders the body of the routed dialog ${name} eagerly; pass a lazy() component as its only child`,
      );
    }
  }
  for (const listed of migrationPaths) {
    if (!existsSync(join(root, listed)) || eagerByPath.has(listed)) {
      continue;
    }
    problems.push(
      `${listed} has no eager routed dialog; take it off the lazy dialog migration list`,
    );
  }
  return problems;
}

function eagerDialogFiles(root: string): ReadonlyMap<string, ReadonlyArray<string>> {
  const files = new Map<string, ReadonlyArray<string>>();
  for (const filePath of listFiles(root)) {
    const relativePath = relativePathOf(root, filePath);
    if (!relativePath.startsWith(FEATURES_FOLDER) || !isTsxFile(filePath)) {
      continue;
    }
    const eagerNames = eagerDialogs(filePath, readFileSync(filePath, 'utf8'));
    if (eagerNames.length === 0) {
      continue;
    }
    files.set(relativePath, eagerNames);
  }
  return files;
}

function eagerDialogs(filePath: string, text: string): ReadonlyArray<string> {
  const source = parsedScript(filePath, text);
  const lazyNames = lazyComponents(source);
  const eagerNames: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isJsxElement(node)) {
      const tag = node.openingElement.tagName.getText(source);
      const isRouted = node.openingElement.attributes.properties.some(
        (attribute) => ts.isJsxAttribute(attribute) && attribute.name.getText(source) === 'route',
      );
      if (routedDialogTags.has(tag) && isRouted && !isLazyBody(node.children, lazyNames, source)) {
        eagerNames.push(tag);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return eagerNames;
}

function lazyComponents(source: ts.SourceFile): ReadonlySet<string> {
  const names = new Set<string>();
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) {
      continue;
    }
    for (const declaration of statement.declarationList.declarations) {
      const { initializer } = declaration;
      const isLazy =
        initializer != null &&
        ts.isCallExpression(initializer) &&
        initializer.expression.getText(source) === 'lazy';
      if (isLazy && ts.isIdentifier(declaration.name)) {
        names.add(declaration.name.text);
      }
    }
  }
  return names;
}

function isLazyBody(
  children: ts.NodeArray<ts.JsxChild>,
  lazyNames: ReadonlySet<string>,
  source: ts.SourceFile,
): boolean {
  const meaningfulChildren = children.filter(
    (child) => !ts.isJsxText(child) || child.getText(source).trim().length > 0,
  );
  const [only] = meaningfulChildren;
  if (meaningfulChildren.length !== 1 || only == null) {
    return false;
  }
  return isLazyElement(only, lazyNames, source);
}

function isLazyElement(
  node: ts.Node,
  lazyNames: ReadonlySet<string>,
  source: ts.SourceFile,
): boolean {
  if (ts.isJsxSelfClosingElement(node)) {
    return lazyNames.has(node.tagName.getText(source));
  }
  if (ts.isJsxElement(node)) {
    return lazyNames.has(node.openingElement.tagName.getText(source));
  }
  if (ts.isJsxExpression(node) && node.expression != null) {
    return isLazyElement(node.expression, lazyNames, source);
  }
  if (ts.isArrowFunction(node) || ts.isParenthesizedExpression(node)) {
    return isLazyElement(ts.isArrowFunction(node) ? node.body : node.expression, lazyNames, source);
  }
  return false;
}
