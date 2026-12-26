import type stylelint from 'stylelint';
import { blankLineRule } from '#source/checks/stylelint/blank-line-rule';
import { borderRule } from '#source/checks/stylelint/border-rule';
import { breakpointRule } from '#source/checks/stylelint/breakpoint-rule';
import { commentRule } from '#source/checks/stylelint/comment-rule';
import { fontFamilyRule } from '#source/checks/stylelint/font-family-rule';
import { pressRule } from '#source/checks/stylelint/press-rule';
import { propertyOrderRule } from '#source/checks/stylelint/property-order-rule';
import { quoteRule } from '#source/checks/stylelint/quote-rule';
import { reducedMotionRule } from '#source/checks/stylelint/reduced-motion-rule';
import { selectorRule } from '#source/checks/stylelint/selector-rule';
import { styleRuleName } from '#source/checks/stylelint/style-rule';

const BASE_SHEET = 'source/client/styles/base.css';
const BREAKPOINTS_SHEET = 'source/client/styles/breakpoints.css';
const KEBAB_CASE = '^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$';
const MAXIMUM_COMPOUND_SELECTORS = 3;
const NUMBER_PRECISION = 5;
const TOKENS_SHEET = 'source/client/styles/tokens.css';
const colorFunctions = ['hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'rgb', 'rgba'];
const colorKeywords = [
  'currentcolor',
  'inherit',
  'initial',
  'none',
  'revert',
  'revert-layer',
  'transparent',
  'unset',
];
const colorBlends = [String.raw`/^color-mix\(/`, String.raw`/^(?:conic|linear|radial)-gradient\(/`];
const plugins = [
  blankLineRule,
  borderRule,
  breakpointRule,
  commentRule,
  fontFamilyRule,
  pressRule,
  propertyOrderRule,
  quoteRule,
  reducedMotionRule,
  selectorRule,
];
const builtInRules = [
  ['alpha-value-notation', 'number'],
  ['at-rule-descriptor-no-unknown', true],
  ['at-rule-descriptor-value-no-unknown', true],
  ['at-rule-disallowed-list', ['custom-media']],
  [
    'at-rule-empty-line-before',
    ['always', { except: ['blockless-after-blockless', 'first-nested'] }],
  ],
  ['at-rule-no-deprecated', true],
  ['at-rule-no-unknown', true],
  ['at-rule-no-vendor-prefix', true],
  ['at-rule-prelude-no-invalid', true],
  ['block-no-empty', true],
  ['block-no-redundant-nested-style-rules', true],
  ['color-function-notation', 'modern'],
  ['color-hex-length', 'long'],
  ['color-named', 'never'],
  ['color-no-hex', true],
  ['color-no-invalid-hex', true],
  ['custom-media-pattern', KEBAB_CASE],
  ['custom-property-pattern', KEBAB_CASE],
  ['declaration-block-no-duplicate-custom-properties', true],
  ['declaration-block-no-duplicate-properties', true],
  ['declaration-block-no-redundant-longhand-properties', true],
  ['declaration-block-no-shorthand-property-overrides', true],
  ['declaration-no-important', true],
  [
    'declaration-property-value-allowed-list',
    {
      '/^(?:accent-color|background-color|border-color|caret-color|color|column-rule-color|fill|outline-color|stroke|text-decoration-color)$/':
        [[String.raw`/^var\(/`], colorKeywords, colorBlends].flat(),
      background: [[String.raw`/^var\(/`, String.raw`/^url\(/`], colorKeywords, colorBlends].flat(),
      'font-family': [String.raw`/^var\(/`],
      'font-size': ['inherit', String.raw`/^var\(--font-size-[a-z]+\)$/`],
    },
  ],
  ['declaration-property-value-keyword-no-deprecated', true],
  ['declaration-property-value-no-unknown', true],
  ['font-family-no-duplicate-names', true],
  ['function-calc-no-unspaced-operator', true],
  ['function-disallowed-list', colorFunctions],
  ['function-linear-gradient-no-nonstandard-direction', true],
  ['function-name-case', 'lower'],
  ['function-no-unknown', true],
  ['function-url-no-scheme-relative', true],
  ['import-notation', 'string'],
  ['keyframe-block-no-duplicate-selectors', true],
  ['keyframe-declaration-no-important', true],
  ['keyframes-name-pattern', KEBAB_CASE],
  ['length-zero-no-unit', [true, { ignore: ['custom-properties'] }]],
  [
    'media-feature-name-disallowed-list',
    ['height', 'max-height', 'max-width', 'min-height', 'min-width', 'width'],
  ],
  ['media-feature-name-no-unknown', true],
  ['media-feature-name-no-vendor-prefix', true],
  ['media-feature-name-value-no-unknown', true],
  ['media-query-no-invalid', true],
  ['media-type-no-deprecated', true],
  ['named-grid-areas-no-invalid', true],
  ['nesting-selector-no-missing-scoping-root', true],
  ['no-descending-specificity', true],
  ['no-duplicate-at-import-rules', true],
  ['no-duplicate-selectors', true],
  ['no-empty-source', true],
  ['no-invalid-double-slash-comments', true],
  ['no-invalid-position-at-import-rule', true],
  ['no-invalid-position-declaration', true],
  ['no-irregular-whitespace', true],
  ['number-max-precision', NUMBER_PRECISION],
  ['property-no-deprecated', true],
  ['property-no-unknown', true],
  ['property-no-vendor-prefix', true],
  ['rule-empty-line-before', ['always', { except: ['first-nested'] }]],
  ['selector-anb-no-unmatchable', true],
  ['selector-attribute-quotes', 'always'],
  ['selector-class-pattern', KEBAB_CASE],
  ['selector-max-compound-selectors', MAXIMUM_COMPOUND_SELECTORS],
  ['selector-max-id', 0],
  ['selector-max-type', 0],
  ['selector-max-universal', 0],
  ['selector-no-deprecated', true],
  ['selector-no-invalid', true],
  ['selector-no-qualifying-type', true],
  ['selector-no-unmatchable', true],
  ['selector-no-vendor-prefix', true],
  ['selector-not-notation', 'complex'],
  ['selector-pseudo-class-no-unknown', true],
  ['selector-pseudo-element-colon-notation', 'double'],
  ['selector-pseudo-element-no-unknown', true],
  ['selector-type-case', 'lower'],
  ['selector-type-no-unknown', true],
  ['shorthand-property-no-redundant-values', true],
  ['string-no-newline', true],
  ['syntax-string-no-invalid', true],
  ['unit-disallowed-list', ['em', 'px']],
  ['unit-no-unknown', true],
  ['value-keyword-case', 'lower'],
  ['value-no-vendor-prefix', true],
] as const satisfies ReadonlyArray<BuiltInRule>;
const sharedPluginNames = new Set(
  plugins.flatMap((plugin) => (plugin === breakpointRule ? [] : [styleRuleName(plugin)])),
);

export function styleConfig(): stylelint.Config {
  return {
    ignoreDisables: true,
    overrides: [
      { files: [BASE_SHEET], rules: switchedOff(['selector-max-type']) },
      {
        files: [BREAKPOINTS_SHEET],
        rules: {
          ...switchedOff(['at-rule-disallowed-list', 'media-feature-name-disallowed-list']),
          [styleRuleName(breakpointRule)]: true,
        },
      },
      { files: [TOKENS_SHEET], rules: switchedOff(['color-no-hex', 'function-disallowed-list']) },
    ],
    plugins,
    rules: {
      ...Object.fromEntries([...sharedPluginNames].map((name) => [name, true])),
      ...Object.fromEntries<unknown>(builtInRules),
    },
  };
}

function switchedOff(names: ReadonlyArray<BuiltInRuleName>): ConfigRules {
  return Object.fromEntries(names.map((name) => [name, null]));
}

type BuiltInRule = readonly [BuiltInRuleName, unknown];

type BuiltInRuleName = keyof stylelint.CoreRules;

type ConfigRules = Exclude<stylelint.Config['rules'], undefined>;
