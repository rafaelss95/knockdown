import { extname, sep } from 'node:path';
import ts from 'typescript';

const SCREENS_FOLDER = `${sep}source${sep}client${sep}screens${sep}`;
const CLIENT_FOLDER = `${sep}source${sep}client${sep}`;
const DATA_TABLE_FILE = `${sep}source${sep}client${sep}parts${sep}data-table.tsx`;
const BUTTON_FILE = `${sep}source${sep}client${sep}parts${sep}button.tsx`;
const COMPONENT_EXTENSION = '.tsx';
const buttonClassPattern = /\bbutton\b|\bpill-button\b|\bicon-pill\b|\bicon-action\b/u;

export function markupProblems(filePath: string, text: string): readonly string[] {
  if (extname(filePath) !== COMPONENT_EXTENSION || !filePath.includes(CLIENT_FOLDER)) {
    return [];
  }
  const source = ts.createSourceFile(
    filePath,
    text,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const problems = new Set<string>();
  const isScreen = filePath.includes(SCREENS_FOLDER);
  const visit = (node: ts.Node): void => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const name = node.tagName.getText(source);
      if (isScreen && /^[a-z]/u.test(name)) {
        problems.add(`${filePath} renders a native <${name}> instead of a design system component`);
      }
      if (name === 'table' && !filePath.endsWith(DATA_TABLE_FILE)) {
        problems.add(`${filePath} renders a table outside DataTable`);
      }
      if (
        name === 'a' &&
        !filePath.endsWith(BUTTON_FILE) &&
        buttonClassPattern.test(classNameOf(node, source))
      ) {
        problems.add(`${filePath} styles a link as a button instead of using ButtonLink`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return [...problems];
}

function classNameOf(
  node: ts.JsxOpeningElement | ts.JsxSelfClosingElement,
  source: ts.SourceFile,
): string {
  for (const attribute of node.attributes.properties) {
    if (ts.isJsxAttribute(attribute) && attribute.name.getText(source) === 'className') {
      return attribute.initializer?.getText(source) ?? '';
    }
  }
  return '';
}
