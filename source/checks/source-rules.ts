import { readFileSync } from 'node:fs';
import { abbreviationProblems } from '#source/checks/abbreviation-rules';
import { architectureProblems } from '#source/checks/architecture-rules';
import {
  blankLineBetweenMemberProblems,
  blankLineInsideFunctionProblems,
  formatterBlankLineProblems,
} from '#source/checks/blank-line-rules';
import { booleanPrefixProblems } from '#source/checks/boolean-prefix-rules';
import { deviceWordProblems } from '#source/checks/breakpoint-rules';
import { classProblems } from '#source/checks/class-rules';
import { clientDomainProblems } from '#source/checks/client-domain-rules';
import { clientStyleText, styleEntryProblems } from '#source/checks/client-styles';
import { colorTokenProblems } from '#source/checks/color-token-rules';
import { controlFlowProblems } from '#source/checks/control-flow-rules';
import { copyNumberProblems } from '#source/checks/copy-number-rules';
import { cssVariableProblems, customPropertyNameProblems } from '#source/checks/css-variable-rules';
import { folderDepthProblems } from '#source/checks/depth-rules';
import {
  designSystemProblems,
  isClientStylesheet,
  isDesignSystemMarkup,
  strayClassProblems,
} from '#source/checks/design-system-rules';
import { endpointProblems } from '#source/checks/endpoint-rules';
import { fileExtensionProblems } from '#source/checks/file-extension-rules';
import { isCssFile, isModuleImportFile, isTypeScriptSourceFile } from '#source/checks/file-kinds';
import { fileSizeProblems } from '#source/checks/file-size-rules';
import { filenameProblems } from '#source/checks/filename-rules';
import { listFiles } from '#source/checks/files';
import { formatterCssProblems } from '#source/checks/formatter-rules';
import { hoverTransformProblems } from '#source/checks/hover-transform-rules';
import { hrefProblems } from '#source/checks/href-rules';
import { identifierProblems } from '#source/checks/identifier-rules';
import { importExtensionProblems, relativeImportProblems } from '#source/checks/import-rules';
import { missingKeyframeNames } from '#source/checks/keyframe-rules';
import { labelProblems } from '#source/checks/label-rules';
import { copyWordProblems, languageProblems } from '#source/checks/language-rules';
import { lazyDialogProblems } from '#source/checks/lazy-dialog-rules';
import { lazyRouteProblems } from '#source/checks/lazy-route-rules';
import { markupProblems } from '#source/checks/markup-rules';
import { migrationProblems } from '#source/checks/migration-rules';
import { nativeControlProblems } from '#source/checks/native-control-rules';
import { polarityProblems } from '#source/checks/polarity-rules';
import { quantityNameProblems } from '#source/checks/quantity-rules';
import { quoteProblems } from '#source/checks/quote-rules';
import { referenceProblems } from '#source/checks/reference-rules';
import { sqlAuditProblems } from '#source/checks/sql-audit-rules';
import { statusNamingProblems } from '#source/checks/status-naming-rules';
import { submitButtonProblems } from '#source/checks/submit-button-rules';
import { testTextProblems } from '#source/checks/test-text-rules';
import { typescriptProblems } from '#source/checks/typescript-rules';
import { valueProblems } from '#source/checks/value-rules';
import { workflowProblems } from '#source/checks/workflow-rules';

const fileInspections: ReadonlyArray<FileInspection> = [
  abbreviationProblems,
  blankLineBetweenMemberProblems,
  blankLineInsideFunctionProblems,
  booleanPrefixProblems,
  classProblems,
  controlFlowProblems,
  copyNumberProblems,
  copyWordProblems,
  designSystemProblems,
  deviceWordProblems,
  endpointProblems,
  fileSizeProblems,
  hrefProblems,
  labelProblems,
  languageProblems,
  lazyRouteProblems,
  markupProblems,
  migrationProblems,
  nativeControlProblems,
  polarityProblems,
  quantityNameProblems,
  quoteProblems,
  referenceProblems,
  sqlAuditProblems,
  submitButtonProblems,
  valueProblems,
  workflowProblems,
];
const moduleInspections: ReadonlyArray<FileInspection> = [
  importExtensionProblems,
  relativeImportProblems,
];
const rootInspections: ReadonlyArray<(root: string) => ReadonlyArray<string>> = [
  architectureProblems,
  clientDomainProblems,
  colorTokenProblems,
  cssVariableProblems,
  customPropertyNameProblems,
  fileExtensionProblems,
  filenameProblems,
  folderDepthProblems,
  identifierProblems,
  lazyDialogProblems,
  statusNamingProblems,
  styleEntryProblems,
  testTextProblems,
];
const styleInspections: ReadonlyArray<FileInspection> = [
  formatterBlankLineProblems,
  formatterCssProblems,
];

export function checkSourceRules(root: string): ReadonlyArray<string> {
  const files = listFiles(root).map((filePath) => ({
    filePath,
    text: readFileSync(filePath, 'utf8'),
  }));
  const clientCss = textOf(files.filter((file) => isClientStylesheet(file.filePath)));
  const markup = textOf(files.filter((file) => isDesignSystemMarkup(file.filePath)));
  return [
    ...rootProblems(root),
    ...files.flatMap((file) => fileProblems(file.filePath, file.text)),
    ...strayClassProblems(clientCss, markup),
    ...missingKeyframeNames(textOf(files.filter((file) => isCssFile(file.filePath)))).map(
      (name) => `CSS animation ${name} has no keyframes`,
    ),
  ];
}

function textOf(files: ReadonlyArray<SourceFile>): string {
  return files.map((file) => file.text).join('');
}

function rootProblems(root: string): ReadonlyArray<string> {
  return [
    ...rootInspections.flatMap((inspect) => inspect(root)),
    ...hoverTransformProblems(clientStyleText(root)),
  ];
}

function fileProblems(filePath: string, text: string): ReadonlyArray<string> {
  return [
    ...(isModuleImportFile(filePath) ? moduleInspections : []),
    ...fileInspections,
    ...(isTypeScriptSourceFile(filePath) ? [typescriptProblems] : styleInspections),
  ].flatMap((inspect) => inspect(filePath, text));
}

type FileInspection = (filePath: string, text: string) => ReadonlyArray<string>;

type SourceFile = { filePath: string; text: string };
