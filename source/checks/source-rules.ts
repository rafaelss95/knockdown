import { readFileSync } from 'node:fs';
import { abbreviationProblems } from '#source/checks/abbreviation-rules.ts';
import { architectureProblems } from '#source/checks/architecture-rules.ts';
import {
  blankLineAfterImportProblems,
  blankLineInsideFunctionProblems,
  formatterBlankLineProblems,
} from '#source/checks/blank-line-rules.ts';
import { breakpointProblems } from '#source/checks/breakpoint-rules.ts';
import { classProblems } from '#source/checks/class-rules.ts';
import { colorTokenProblems } from '#source/checks/color-token-rules.ts';
import { controlFlowProblems } from '#source/checks/control-flow-rules.ts';
import {
  customPropertyOrderProblems,
  propertyOrderProblems,
} from '#source/checks/css-order-rules.ts';
import { cssProblems, missingKeyframeNames } from '#source/checks/css-rules.ts';
import { cssSpacingProblems, formatterCssProblems } from '#source/checks/css-spacing-rules.ts';
import { cssVariableProblems } from '#source/checks/css-variable-rules.ts';
import { cssDepthProblems, folderDepthProblems } from '#source/checks/depth-rules.ts';
import {
  designSystemProblems,
  isClientStylesheet,
  isDesignSystemMarkup,
  strayClassProblems,
} from '#source/checks/design-system-rules.ts';
import { endpointProblems } from '#source/checks/endpoint-rules.ts';
import { fileExtensionProblems } from '#source/checks/file-extension-rules.ts';
import {
  isConventionScriptFile,
  isCssFile,
  isModuleImportFile,
  isOxfmtConfigFile,
  isPackageJsonFile,
  isTypeScriptSourceFile,
} from '#source/checks/file-kinds.ts';
import { filenameProblems } from '#source/checks/filename-rules.ts';
import { listFiles } from '#source/checks/files.ts';
import { hrefProblems } from '#source/checks/href-rules.ts';
import { identifierProblems } from '#source/checks/identifier-rules.ts';
import { importCycleProblems, relativeImportProblems } from '#source/checks/import-rules.ts';
import { labelProblems } from '#source/checks/label-rules.ts';
import { languageProblems } from '#source/checks/language-rules.ts';
import { markupProblems } from '#source/checks/markup-rules.ts';
import { nativeControlProblems } from '#source/checks/native-control-rules.ts';
import { nullComparisonProblems } from '#source/checks/null-comparison-rules.ts';
import { oxlintConfigProblems } from '#source/checks/oxlint-rules.ts';
import { polarityProblems } from '#source/checks/polarity-rules.ts';
import { quantityNameProblems } from '#source/checks/quantity-rules.ts';
import { quoteProblems } from '#source/checks/quote-rules.ts';
import {
  scriptConventionProblems,
  siteStylesheetConventionProblems,
} from '#source/checks/script-conventions-pass.ts';
import { submitButtonProblems } from '#source/checks/submit-button-rules.ts';
import { typeScaleProblems } from '#source/checks/type-scale-rules.ts';
import { typescriptProblems } from '#source/checks/typescript-rules.ts';
import { valueProblems } from '#source/checks/value-rules.ts';
import { workflowProblems } from '#source/checks/workflow-rules.ts';

export function checkSourceRules(root: string): readonly string[] {
  const problems: string[] = [];
  let css = '';
  let markup = '';
  let clientCss = '';
  problems.push(...architectureProblems(root));
  problems.push(...importCycleProblems(root));
  problems.push(...nullComparisonProblems(root));
  problems.push(...fileExtensionProblems(root));
  problems.push(...filenameProblems(root));
  problems.push(...colorTokenProblems(root));
  problems.push(...cssVariableProblems(root));
  problems.push(...siteStylesheetConventionProblems(root));
  problems.push(...identifierProblems(root));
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
    }
    problems.push(...abbreviationProblems(filePath, text));
    problems.push(...blankLineAfterImportProblems(filePath, text));
    problems.push(...blankLineInsideFunctionProblems(filePath, text));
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
