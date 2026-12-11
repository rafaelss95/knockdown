import { existsSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import ts from 'typescript';
import { hasExtension } from '#source/checks/file-kinds';
import { listFiles } from '#source/checks/files';

const FEATURES_FOLDER = `source${sep}client${sep}features${sep}`;
const routedDialogTags = new Set(['Dialog', 'FormDialog', 'Sheet']);
const eagerDialogMigration: readonly string[] = [
  'source/client/features/bids/bid-row-actions.tsx',
  'source/client/features/common/target-form.tsx',
  'source/client/features/groups/groups-screen.tsx',
  'source/client/features/groups/join-dialog.tsx',
  'source/client/features/imports/imports-screen.tsx',
  'source/client/features/lot/bids-panel.tsx',
  'source/client/features/lot/checklist-panel.tsx',
  'source/client/features/lot/comparables-panel.tsx',
  'source/client/features/lot/cost-sheet.tsx',
  'source/client/features/lot/deal-panel.tsx',
  'source/client/features/lot/deal-terms-panel.tsx',
  'source/client/features/lot/debts-panel.tsx',
  'source/client/features/lot/documents-panel.tsx',
  'source/client/features/lot/dossier-layout.tsx',
  'source/client/features/lot/lot-facts.tsx',
  'source/client/features/lot/move-panel.tsx',
  'source/client/features/lot/record-reading-panel.tsx',
  'source/client/features/lot/reviews-panel.tsx',
  'source/client/features/lot/sale-terms-panel.tsx',
  'source/client/features/lot/scenario-form.tsx',
  'source/client/features/lots/lot-filters.tsx',
  'source/client/features/lots/lot-selection.tsx',
  'source/client/features/members/assumptions-panel.tsx',
  'source/client/features/members/members-panel.tsx',
  'source/client/features/pipeline/pipeline-lanes.tsx',
  'source/client/features/pipeline/triage-rules.tsx',
  'source/client/features/shell/account-menu.tsx',
  'source/client/features/shell/notifications.tsx',
];

export function lazyDialogProblems(
  root: string,
  migration: readonly string[] = eagerDialogMigration,
): readonly string[] {
  const problems: string[] = [];
  const eagerFiles = new Set<string>();
  for (const filePath of listFiles(root)) {
    const relativePath = filePath.slice(root.length + 1);
    if (!relativePath.startsWith(FEATURES_FOLDER) || !hasExtension(filePath, '.tsx')) {
      continue;
    }
    const eager = eagerDialogs(filePath, readFileSync(filePath, 'utf8'));
    if (eager.length === 0) {
      continue;
    }
    const listed = relativePath.replaceAll('\\', '/');
    eagerFiles.add(listed);
    if (migration.includes(listed)) {
      continue;
    }
    for (const name of eager) {
      problems.push(
        `${listed} renders the body of the routed dialog ${name} eagerly; pass a lazy() component as its only child`,
      );
    }
  }
  for (const listed of migration) {
    if (existsSync(join(root, listed)) && !eagerFiles.has(listed)) {
      problems.push(
        `${listed} has no eager routed dialog; take it off the lazy dialog migration list`,
      );
    }
  }
  return problems;
}

export function missingLazyDialogFiles(
  root: string,
  migration: readonly string[] = eagerDialogMigration,
): readonly string[] {
  return migration
    .filter((listed) => !existsSync(join(root, listed)))
    .map((listed) => `${listed} does not exist; take it off the lazy dialog migration list`);
}

function eagerDialogs(filePath: string, text: string): readonly string[] {
  const source = ts.createSourceFile(
    filePath,
    text,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const lazyNames = lazyComponents(source);
  const eager: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isJsxElement(node)) {
      const tag = node.openingElement.tagName.getText(source);
      const isRouted = node.openingElement.attributes.properties.some(
        (attribute) => ts.isJsxAttribute(attribute) && attribute.name.getText(source) === 'route',
      );
      if (routedDialogTags.has(tag) && isRouted && !isLazyBody(node.children, lazyNames, source)) {
        eager.push(tag);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return eager;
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
  const meaningful = children.filter(
    (child) => !ts.isJsxText(child) || child.getText(source).trim().length > 0,
  );
  const [only] = meaningful;
  if (meaningful.length !== 1 || only == null) {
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
