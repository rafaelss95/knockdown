import { readFileSync } from 'node:fs';
import { architectureProblems } from '#source/checks/architecture-rules';
import { deviceWordProblems } from '#source/checks/breakpoint-rules';
import { clientDomainProblems } from '#source/checks/client-domain-rules';
import { clientStyleText, styleEntryProblems } from '#source/checks/client-styles';
import { colorTokenProblems } from '#source/checks/color-token-rules';
import { copyNumberProblems } from '#source/checks/copy-number-rules';
import { customPropertyNameProblems } from '#source/checks/custom-property-rules';
import {
  designSystemProblems,
  isClientStylesheet,
  isDesignSystemMarkup,
  strayClassProblems,
} from '#source/checks/design-system-rules';
import { endpointProblems } from '#source/checks/endpoint-rules';
import { listFiles } from '#source/checks/files';
import { hoverTransformProblems } from '#source/checks/hover-transform-rules';
import { lazyDialogProblems } from '#source/checks/lazy-dialog-rules';
import { lazyRouteProblems } from '#source/checks/lazy-route-rules';
import { markupProblems } from '#source/checks/markup-rules';
import { migrationProblems } from '#source/checks/migration-rules';
import { nativeControlProblems } from '#source/checks/native-control-rules';
import { sqlAuditProblems } from '#source/checks/sql-audit-rules';
import { statusNamingProblems } from '#source/checks/status-naming-rules';
import { submitButtonProblems } from '#source/checks/submit-button-rules';
import { testTextProblems } from '#source/checks/test-text-rules';
import { workflowStepProblems } from '#source/checks/workflow-step-rules';

const fileInspections = [
  copyNumberProblems,
  designSystemProblems,
  deviceWordProblems,
  endpointProblems,
  lazyRouteProblems,
  markupProblems,
  migrationProblems,
  nativeControlProblems,
  sqlAuditProblems,
  submitButtonProblems,
] as const satisfies ReadonlyArray<FileInspection>;
const rootInspections = [
  architectureProblems,
  clientDomainProblems,
  colorTokenProblems,
  customPropertyNameProblems,
  lazyDialogProblems,
  statusNamingProblems,
  styleEntryProblems,
  testTextProblems,
  workflowStepProblems,
] as const satisfies ReadonlyArray<(root: string) => ReadonlyArray<string>>;

export function checkSourceRules(root: string): ReadonlyArray<string> {
  const files = listFiles(root).map((filePath) => ({
    filePath,
    text: readFileSync(filePath, 'utf8'),
  }));
  const clientCss = textOf(files.filter((file) => isClientStylesheet(file.filePath)));
  const markup = textOf(files.filter((file) => isDesignSystemMarkup(file.filePath)));
  return [
    rootInspections.flatMap((inspect) => inspect(root)),
    hoverTransformProblems(clientStyleText(root)),
    files.flatMap(({ filePath, text }) =>
      fileInspections.flatMap((inspect) => inspect(filePath, text)),
    ),
    strayClassProblems(clientCss, markup),
  ].flat();
}

function textOf(files: ReadonlyArray<SourceFile>): string {
  return files.map((file) => file.text).join('');
}

type FileInspection = (filePath: string, text: string) => ReadonlyArray<string>;

type SourceFile = { filePath: string; text: string };
