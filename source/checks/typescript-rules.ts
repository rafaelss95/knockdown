import { join } from "node:path";
import ts from "typescript";
import { scriptKindForPath } from "#source/checks/file-kinds.ts";

const visibleAttributeNames = new Set(["alt", "aria-label", "placeholder", "title"]);

function isCopyFile(filePath: string): boolean {
  return (
    filePath.endsWith(join("source", "adapters", "http", "copy.ts")) ||
    filePath.endsWith(join("source", "client", "copy.ts"))
  );
}

export function typescriptProblems(filePath: string, text: string): readonly string[] {
  const sourceFile = ts.createSourceFile(
    filePath,
    text,
    ts.ScriptTarget.Latest,
    true,
    scriptKindForPath(filePath),
  );
  const problems: string[] = [];
  if (hasComment(sourceFile)) {
    problems.push(`${filePath} has a comment`);
  }
  const visit = (node: ts.Node): void => {
    if (ts.isEnumDeclaration(node)) {
      for (const member of node.members) {
        if (ts.isIdentifier(member.name) && !/^[A-Z][A-Z\d_]*$/u.test(member.name.text)) {
          problems.push(`${filePath} uses a non-uppercase enum member ${member.name.text}`);
        }
      }
    }
    if (ts.isInterfaceDeclaration(node)) {
      problems.push(`${filePath} uses an interface where a type is required`);
    }
    if (ts.isUnionTypeNode(node) && isLiteralUnion(node)) {
      problems.push(`${filePath} uses a literal union where an enum is required`);
    }
    if (!isCopyFile(filePath) && ts.isJsxText(node) && hasLetters(node.getText())) {
      problems.push(`${filePath} has visible text outside a copy module`);
    }
    if (ts.isJsxAttribute(node)) {
      problems.push(...jsxAttributeProblems(filePath, node));
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return problems;
}

function jsxAttributeProblems(filePath: string, node: ts.JsxAttribute): readonly string[] {
  const problems: string[] = [];
  const attributeName = jsxAttributeName(node.name);
  if (attributeName === "style") {
    problems.push(`${filePath} uses an inline style`);
  }
  if (
    !isCopyFile(filePath) &&
    visibleAttributeNames.has(attributeName) &&
    node.initializer != null &&
    ts.isStringLiteral(node.initializer) &&
    hasLetters(node.initializer.text)
  ) {
    problems.push(`${filePath} has visible text outside a copy module`);
  }
  return problems;
}

function jsxAttributeName(name: ts.JsxAttributeName): string {
  if (ts.isIdentifier(name)) {
    return name.text;
  }
  return name.getText();
}

function isLiteralUnion(node: ts.UnionTypeNode): boolean {
  return node.types.every((part) => ts.isLiteralTypeNode(part));
}

function hasComment(sourceFile: ts.SourceFile): boolean {
  const text = sourceFile.getFullText();
  let hasFound = false;
  const visit = (node: ts.Node): void => {
    if (hasFound) {
      return;
    }
    const leading = ts.getLeadingCommentRanges(text, node.pos);
    const trailing = ts.getTrailingCommentRanges(text, node.end);
    if ((leading != null && leading.length > 0) || (trailing != null && trailing.length > 0)) {
      hasFound = true;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return hasFound;
}

function hasLetters(text: string): boolean {
  return /[\p{L}]/u.test(text);
}
