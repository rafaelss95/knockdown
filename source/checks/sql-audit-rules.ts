import { sep } from 'node:path';
import ts from 'typescript';
import { isTypeScriptSourceFile, scriptKindForPath } from '#source/checks/file-kinds';

const DATABASE_FOLDER = `${sep}source${sep}adapters${sep}database${sep}`;
const auditColumns = ['created_at', 'created_by', 'updated_at', 'updated_by'] as const;
const updateColumns = ['updated_at', 'updated_by'] as const;
const removableTables = ['notification_states'] as const;
const softDeletedTables = [
  'bids',
  'comparables',
  'cost_lines',
  'deal_members',
  'debts',
  'import_files',
  'list_searches',
  'memberships',
] as const;

export function softDeletedTableNames(): readonly string[] {
  return softDeletedTables;
}

export function sqlAuditProblems(filePath: string, text: string): readonly string[] {
  if (!isTypeScriptSourceFile(filePath) || !filePath.includes(DATABASE_FOLDER)) {
    return [];
  }
  const problems: string[] = [];
  for (const query of queriesIn(filePath, text)) {
    problems.push(...queryProblems(filePath, query));
  }
  return problems;
}

function queriesIn(filePath: string, text: string): readonly string[] {
  const tree = ts.createSourceFile(
    filePath,
    text,
    ts.ScriptTarget.Latest,
    true,
    scriptKindForPath(filePath),
  );
  const queries: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isStringLiteralLike(node)) {
      queries.push(node.text);
    }
    if (ts.isTemplateExpression(node)) {
      queries.push(node.getText(tree).slice(1, -1));
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return queries.filter((query) => /^(?:DELETE|INSERT|SELECT|UPDATE)\b/u.test(query));
}

function queryProblems(filePath: string, query: string): readonly string[] {
  const [, statement = '', table = ''] =
    /^(DELETE FROM|INSERT INTO|SELECT|UPDATE) ?(\w*)/u.exec(query) ?? [];
  switch (statement) {
    case 'DELETE FROM':
      return removableTables.some((name) => name === table)
        ? []
        : [`${filePath} deletes rows of ${table}, so mark them with is_deleted instead`];
    case 'INSERT INTO':
      return table.length === 0 || auditColumns.every((column) => query.includes(column))
        ? []
        : [`${filePath} inserts into ${table} without ${auditColumns.join(', ')}`];
    case 'SELECT':
      return softDeletedTables
        .filter((name) => new RegExp(`\\b(?:FROM|JOIN) ${name}\\b`, 'u').test(query))
        .filter((name) => !new RegExp(`\\b(?:${name}\\.)?is_deleted = 0\\b`, 'u').test(query))
        .map((name) => `${filePath} reads ${name} without skipping deleted rows`);
    case 'UPDATE':
      return updateColumns.every((column) => query.includes(`${column} =`))
        ? []
        : [`${filePath} updates ${table} without setting ${updateColumns.join(' and ')}`];
    default:
      return [];
  }
}
