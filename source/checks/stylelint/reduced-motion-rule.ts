import type { Container, Rule } from 'postcss';
import { memberNamed } from '#source/checks/enum-member';
import { isAtRule, styleRule } from '#source/checks/stylelint/style-rule';

const SPACE_PATTERN = /\s+/gu;
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const STILL_VALUE = 'none';

enum Motion {
  ANIMATION = 'animation',
  TRANSITION = 'transition',
}

const motionByProperty: Readonly<Record<string, Motion>> = {
  animation: Motion.ANIMATION,
  'animation-name': Motion.ANIMATION,
  transition: Motion.TRANSITION,
  'transition-property': Motion.TRANSITION,
};
export const reducedMotionRule = styleRule('reduced-motion', (root, report) => {
  const stilled = new Set<string>();
  const moving: Rule[] = [];
  root.walkRules((rule) => {
    if (!isInsideReducedMotion(rule.parent)) {
      moving.push(rule);
      return;
    }
    for (const coverage of coverages(rule, stilledMotions(rule))) {
      stilled.add(coverage.key);
    }
  });
  for (const rule of moving) {
    for (const coverage of coverages(rule, movingMotions(rule))) {
      if (stilled.has(coverage.key)) {
        continue;
      }
      report({
        message: `Set ${coverage.motion}: ${STILL_VALUE} on ${coverage.selector} inside @media ${REDUCED_MOTION_QUERY} in this sheet`,
        node: rule,
      });
    }
  }
});

function coverages(rule: Rule, motions: ReadonlySet<Motion>): ReadonlyArray<Coverage> {
  return [...motions].flatMap((motion) =>
    rule.selectors.map((selector) => ({
      key: `${motion} ${selector.replaceAll(SPACE_PATTERN, ' ').trim()}`,
      motion,
      selector,
    })),
  );
}

function movingMotions(rule: Rule): ReadonlySet<Motion> {
  const motions = new Set<Motion>();
  rule.each((node) => {
    if (node.type !== 'decl' || node.value.trim() === STILL_VALUE) {
      return;
    }
    const motion = motionByProperty[node.prop];
    if (motion != null) {
      motions.add(motion);
    }
  });
  return motions;
}

function stilledMotions(rule: Rule): ReadonlySet<Motion> {
  const motions = new Set<Motion>();
  rule.each((node) => {
    if (node.type !== 'decl' || node.value.trim() !== STILL_VALUE) {
      return;
    }
    const motion = memberNamed(Object.values(Motion), node.prop);
    if (motion != null) {
      motions.add(motion);
    }
  });
  return motions;
}

function isInsideReducedMotion(parent: Container | undefined): boolean {
  if (!isAtRule(parent)) {
    return false;
  }
  return parent.params === REDUCED_MOTION_QUERY || isInsideReducedMotion(parent.parent);
}

type Coverage = { key: string; motion: Motion; selector: string };
