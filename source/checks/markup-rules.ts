import { sep } from 'node:path';
import ts from 'typescript';
import { CLIENT_FOLDER, isTsxFile, parsedScript } from '#source/checks/file-kinds';

const DATA_VIEW_FILE = `${CLIENT_FOLDER}design-system${sep}data-view.tsx`;
const BUTTON_FILE = `${CLIENT_FOLDER}design-system${sep}button.tsx`;
const BUTTON_CLASS_PATTERN = /\bbutton\b|\bpill-button\b|\bicon-pill\b|\bicon-action\b/u;

export function markupProblems(filePath: string, text: string): ReadonlyArray<string> {
  if (!isTsxFile(filePath) || !filePath.includes(CLIENT_FOLDER)) {
    return [];
  }
  const source = parsedScript(filePath, text);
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
        BUTTON_CLASS_PATTERN.test(classNameOf(node, source) ?? '')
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
): string | null {
  for (const attribute of node.attributes.properties) {
    if (ts.isJsxAttribute(attribute) && attribute.name.getText(source) === 'className') {
      return attribute.initializer?.getText(source) ?? null;
    }
  }
  return null;
}
