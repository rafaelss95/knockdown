import { readFileSync } from 'node:fs';
import { abbreviationProblems } from '#source/checks/abbreviation-rules';
import { architectureProblems } from '#source/checks/architecture-rules';
import {
  blankLineAfterImportProblems,
  blankLineInsideFunctionProblems,
  formatterBlankLineProblems,
} from '#source/checks/blank-line-rules';
import { breakpointProblems, deviceWordProblems } from '#source/checks/breakpoint-rules';
import { classProblems } from '#source/checks/class-rules';
import { clientDomainProblems } from '#source/checks/client-domain-rules';
import {
  clientStyleEntryPath,
  clientStyleText,
  styleEntryProblems,
} from '#source/checks/client-styles';
import { colorTokenProblems } from '#source/checks/color-token-rules';
import { controlFlowProblems } from '#source/checks/control-flow-rules';
import { customPropertyOrderProblems, propertyOrderProblems } from '#source/checks/css-order-rules';
import { cssProblems, missingKeyframeNames } from '#source/checks/css-rules';
import { cssSpacingProblems, formatterCssProblems } from '#source/checks/css-spacing-rules';
import { cssVariableProblems } from '#source/checks/css-variable-rules';
import { cssDepthProblems, folderDepthProblems } from '#source/checks/depth-rules';
import {
  designSystemProblems,
  isClientStylesheet,
  isDesignSystemMarkup,
  strayClassProblems,
} from '#source/checks/design-system-rules';
import { endpointProblems } from '#source/checks/endpoint-rules';
import { fileExtensionProblems } from '#source/checks/file-extension-rules';
import {
  isConventionScriptFile,
  isCssFile,
  isModuleImportFile,
  isOxfmtConfigFile,
  isPackageJsonFile,
  isTypeScriptSourceFile,
} from '#source/checks/file-kinds';
import { fileSizeProblems } from '#source/checks/file-size-rules';
import { filenameProblems } from '#source/checks/filename-rules';
import { listFiles } from '#source/checks/files';
import { hoverTransformProblems } from '#source/checks/hover-transform-rules';
import { hrefProblems } from '#source/checks/href-rules';
import { identifierProblems } from '#source/checks/identifier-rules';
import {
  importCycleProblems,
  importExtensionProblems,
  relativeImportProblems,
} from '#source/checks/import-rules';
import { labelProblems } from '#source/checks/label-rules';
import { languageProblems } from '#source/checks/language-rules';
import { lazyDialogProblems } from '#source/checks/lazy-dialog-rules';
import { lazyRouteProblems } from '#source/checks/lazy-route-rules';
import { markupProblems } from '#source/checks/markup-rules';
import { nativeControlProblems } from '#source/checks/native-control-rules';
import { nullComparisonProblems } from '#source/checks/null-comparison-rules';
import { oxlintConfigProblems } from '#source/checks/oxlint-rules';
import { polarityProblems } from '#source/checks/polarity-rules';
import { pressProblems } from '#source/checks/press-rules';
import { bracketAccessProblems } from '#source/checks/property-access-rules';
import { quantityNameProblems } from '#source/checks/quantity-rules';
import { quoteProblems } from '#source/checks/quote-rules';
import {
  scriptConventionProblems,
  siteStylesheetConventionProblems,
} from '#source/checks/script-conventions-pass';
import {
  declarationValueProblems,
  elementSelectorProblems,
} from '#source/checks/selector-element-rules';
import { sqlAuditProblems } from '#source/checks/sql-audit-rules';
import { statusNamingProblems } from '#source/checks/status-naming-rules';
import { submitButtonProblems } from '#source/checks/submit-button-rules';
import { typeScaleProblems } from '#source/checks/type-scale-rules';
import { typescriptProblems } from '#source/checks/typescript-rules';
import { valueProblems } from '#source/checks/value-rules';
import { workflowProblems } from '#source/checks/workflow-rules';

export function checkSourceRules(root: string): readonly string[] {
  const problems: string[] = [];
  let css = '';
  let markup = '';
  let clientCss = '';
  problems.push(...architectureProblems(root));
  problems.push(...clientDomainProblems(root));
  problems.push(...lazyDialogProblems(root));
  problems.push(...importCycleProblems(root));
  problems.push(...nullComparisonProblems(root));
  problems.push(...fileExtensionProblems(root));
  problems.push(...filenameProblems(root));
  problems.push(...colorTokenProblems(root));
  problems.push(...cssVariableProblems(root));
  problems.push(...siteStylesheetConventionProblems(root));
  problems.push(...identifierProblems(root));
  problems.push(...statusNamingProblems(root));
  problems.push(...hoverTransformProblems(clientStyleEntryPath(), clientStyleText(root)));
  problems.push(
    ...styleEntryProblems(
      root,
      listFiles(root).filter((filePath) => isClientStylesheet(filePath)),
    ),
  );
  problems.push(...folderDepthProblems(root));
  for (const filePath of listFiles(root)) {
    const text = readFileSync(filePath, 'utf8');
    if (isDesignSystemMarkup(filePath)) {
      markup += text;
    }
    if (isClientStylesheet(filePath)) {
      clientCss += text;
    }
    if (isModuleImportFile(filePath)) {
      problems.push(...relativeImportProblems(filePath, text));
      problems.push(...importExtensionProblems(filePath, text));
    }
    problems.push(...abbreviationProblems(filePath, text));
    problems.push(...fileSizeProblems(filePath, text));
    problems.push(...deviceWordProblems(filePath, text));
    problems.push(...lazyRouteProblems(filePath, text));
    problems.push(...blankLineAfterImportProblems(filePath, text));
    problems.push(...blankLineInsideFunctionProblems(filePath, text));
    problems.push(...bracketAccessProblems(filePath, text));
    if (isConventionScriptFile(filePath)) {
      problems.push(...scriptConventionProblems(filePath, text));
    } else {
      problems.push(...polarityProblems(filePath, text));
    }
    problems.push(...controlFlowProblems(filePath, text));
    problems.push(...hrefProblems(filePath, text));
    problems.push(...labelProblems(filePath, text));
    problems.push(...nativeControlProblems(filePath, text));
    problems.push(...submitButtonProblems(filePath, text));
    problems.push(...quoteProblems(filePath, text));
    problems.push(...endpointProblems(filePath, text));
    problems.push(...sqlAuditProblems(filePath, text));
    problems.push(...markupProblems(filePath, text));
    problems.push(...designSystemProblems(filePath, text));
    problems.push(...valueProblems(filePath, text));
    problems.push(...classProblems(filePath, text));
    problems.push(...languageProblems(filePath, text));
    problems.push(...workflowProblems(filePath, text));
    problems.push(...quantityNameProblems(filePath, text));
    problems.push(...oxlintConfigProblems(filePath, text));
    problems.push(...cssDepthProblems(filePath, text));
    if (isTypeScriptSourceFile(filePath)) {
      problems.push(...typescriptProblems(filePath, text));
      continue;
    }
    if (isOxfmtConfigFile(filePath) || isPackageJsonFile(filePath)) {
      problems.push(...formatterCssProblems(filePath, text));
      problems.push(...formatterBlankLineProblems(filePath, text));
    }
    if (isCssFile(filePath)) {
      problems.push(...cssProblems(filePath, text));
      problems.push(...cssSpacingProblems(filePath, text));
      problems.push(...breakpointProblems(filePath, text));
      problems.push(...pressProblems(filePath, text));
      problems.push(...elementSelectorProblems(filePath, text));
      problems.push(...declarationValueProblems(filePath, text));
      problems.push(...customPropertyOrderProblems(filePath, text));
      problems.push(...propertyOrderProblems(filePath, text));
      problems.push(...typeScaleProblems(filePath, text));
      css += text;
    }
  }
  problems.push(...strayClassProblems(clientCss, markup));
  for (const name of missingKeyframeNames(css)) {
    problems.push(`CSS animation ${name} has no keyframes`);
  }
  return problems;
}
