import { sep } from 'node:path';
import ts from 'typescript';
import { isTypeScriptSourceFile, parsedScript } from '#source/checks/file-kinds';

const STATEMENT_START_PATTERN = /^(?:DELETE|INSERT|SELECT|UPDATE)\b/u;
const STATEMENT_PATTERN = /^(DELETE FROM|INSERT INTO|SELECT|UPDATE) ?(\w*)/u;
const DATABASE_FOLDER = `${sep}source${sep}adapters${sep}database${sep}`;
export const auditColumns = ['created_at', 'created_by', 'updated_at', 'updated_by'] as const;
const updateColumns = ['updated_at', 'updated_by'] as const;
const removableTables = ['notification_states'] as const;
export const softDeletedTables = [
  'access_emails',
  'bids',
  'comparables',
  'cost_lines',
  'deal_members',
  'debts',
  'import_files',
  'list_searches',
  'memberships',
  'purchase_groups',
] as const;

export function sqlAuditProblems(filePath: string, text: string): ReadonlyArray<string> {
  if (!isTypeScriptSourceFile(filePath) || !filePath.includes(DATABASE_FOLDER)) {
    return [];
  }
  const problems: string[] = [];
  for (const query of queriesIn(filePath, text)) {
    problems.push(...queryProblems(filePath, query));
  }
  return problems;
}

function queriesIn(filePath: string, text: string): ReadonlyArray<string> {
  const tree = parsedScript(filePath, text);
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
  return queries.filter((query) => STATEMENT_START_PATTERN.test(query));
}

function queryProblems(filePath: string, query: string): ReadonlyArray<string> {
  const [, statement = '', table = ''] = STATEMENT_PATTERN.exec(query) ?? [];
  const problem = problemOf(statement, table, query);
  return problem == null ? unfilteredReads(filePath, statement, query) : [`${filePath} ${problem}`];
}

function problemOf(statement: string, table: string, query: string): string | null {
  const isRemovable = removableTables.some((name) => name === table);
  if (statement === 'DELETE FROM' && !isRemovable) {
    return `deletes rows of ${table}, so mark them with is_deleted instead`;
  }
  const isAudited = auditColumns.every((column) => query.includes(column));
  if (statement === 'INSERT INTO' && table.length > 0 && !isAudited) {
    return `inserts into ${table} without ${auditColumns.join(', ')}`;
  }
  const isStamped = updateColumns.every((column) => query.includes(`${column} =`));
  return statement === 'UPDATE' && !isStamped
    ? `updates ${table} without setting ${updateColumns.join(' and ')}`
    : null;
}

function unfilteredReads(
  filePath: string,
  statement: string,
  query: string,
): ReadonlyArray<string> {
  const problems: string[] = [];
  for (const name of statement === 'SELECT' ? softDeletedTables : []) {
    const isRead = new RegExp(`\\b(?:FROM|JOIN) ${name}\\b`, 'u').test(query);
    const isFiltered = new RegExp(`\\b(?:${name}\\.)?is_deleted = 0\\b`, 'u').test(query);
    if (!isRead || isFiltered) {
      continue;
    }
    problems.push(`${filePath} reads ${name} without skipping deleted rows`);
  }
  return problems;
}
