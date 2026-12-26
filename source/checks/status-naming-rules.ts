import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { isScriptFile, parsedScript } from '#source/checks/file-kinds';
import { listFiles } from '#source/checks/files';

const CAPITALIZED_WORD_PATTERN = /[A-Z][a-z\d]*/gu;
const lifecycleMembers = ['ACTIVE', 'ARCHIVED'] as const;
const statusNames = ['status', 'statuses'] as const;
const STATUS_SUFFIX = 'Status';
const MINIMUM_QUALIFIED_WORD_COUNT = 3;

export function statusNamingProblems(root: string): ReadonlyArray<string> {
  return statusNamingProblemsIn(
    listFiles(root).flatMap((filePath) =>
      isScriptFile(filePath) ? [{ filePath, text: readFileSync(filePath, 'utf8') }] : [],
    ),
  );
}

export function statusNamingProblemsIn(files: ReadonlyArray<SourceText>): ReadonlyArray<string> {
  const trees = files.map(({ filePath, text }) => parsedScript(filePath, text));
  const enums = trees.flatMap((tree) => statusEnums(tree));
  const lifecycleNames = new Set<string>();
  for (const declaration of enums) {
    if (!isLifecycle(declaration)) {
      continue;
    }
    lifecycleNames.add(declaration.name.text);
  }
  const problems: string[] = [];
  for (const declaration of enums) {
    if (lifecycleNames.has(declaration.name.text) || isQualified(declaration.name.text)) {
      continue;
    }
    problems.push(
      `${declaration.getSourceFile().fileName} names the enum ${declaration.name.text} with no aspect, so call it <Entity><Aspect>Status`,
    );
  }
  for (const tree of trees) {
    problems.push(...statusDeclarationProblems(tree, lifecycleNames));
  }
  return problems;
}

function isLifecycle(declaration: ts.EnumDeclaration): boolean {
  const names = declaration.members.map((member) => member.name.getText()).toSorted();
  return (
    names.length === lifecycleMembers.length &&
    names.every((name, index) => name === lifecycleMembers[index])
  );
}

function isQualified(name: string): boolean {
  return (name.match(CAPITALIZED_WORD_PATTERN) ?? []).length >= MINIMUM_QUALIFIED_WORD_COUNT;
}

function isStatusName(name: ts.Node): name is ts.Identifier {
  return ts.isIdentifier(name) && statusNames.some((statusName) => statusName === name.text);
}

function mentionsLifecycle(type: ts.TypeNode, lifecycleNames: ReadonlySet<string>): boolean {
  let isMentioned = false;
  const visit = (node: ts.Node): void => {
    if (ts.isTypeReferenceNode(node) && lifecycleNames.has(node.typeName.getText())) {
      isMentioned = true;
    }
    ts.forEachChild(node, visit);
  };
  visit(type);
  return isMentioned;
}

function statusDeclarationProblems(
  tree: ts.SourceFile,
  lifecycleNames: ReadonlySet<string>,
): ReadonlyArray<string> {
  const problems: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isBindingElement(node) && isStatusName(node.name)) {
      problems.push(
        `${tree.fileName} destructures ${node.name.text} with no type to tell its aspect, so name it after its aspect`,
      );
    }
    if (
      isTypedDeclaration(node) &&
      isStatusName(node.name) &&
      (node.type == null || !mentionsLifecycle(node.type, lifecycleNames))
    ) {
      problems.push(
        `${tree.fileName} declares ${node.name.text} for something other than active or archived, so name it after its aspect`,
      );
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return problems;
}

function isTypedDeclaration(
  node: ts.Node,
): node is ts.ParameterDeclaration | ts.PropertySignature | ts.VariableDeclaration {
  return ts.isParameter(node) || ts.isPropertySignature(node) || ts.isVariableDeclaration(node);
}

function statusEnums(tree: ts.SourceFile): ReadonlyArray<ts.EnumDeclaration> {
  const enums: ts.EnumDeclaration[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isEnumDeclaration(node) && node.name.text.endsWith(STATUS_SUFFIX)) {
      enums.push(node);
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return enums;
}

type SourceText = { filePath: string; text: string };
