import { extname, sep } from 'node:path';
import ts from 'typescript';

const CLIENT_FOLDER = `${sep}source${sep}client${sep}`;
const DATA_VIEW_FILE = `${sep}source${sep}client${sep}design-system${sep}data-view.tsx`;
const BUTTON_FILE = `${sep}source${sep}client${sep}design-system${sep}button.tsx`;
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
  const visit = (node: ts.Node): void => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const name = node.tagName.getText(source);
      if (name === 'table' && !filePath.endsWith(DATA_VIEW_FILE)) {
        problems.add(`${filePath} renders a table outside DataView`);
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
