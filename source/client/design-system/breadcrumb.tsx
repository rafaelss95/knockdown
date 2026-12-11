import type { ReactNode } from 'react';
import { Fragment } from 'react';
import { Box, BoxElement, BoxLook } from '#source/client/design-system/box.tsx';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
import { TextLink } from '#source/client/design-system/text-link.tsx';
import { Text } from '#source/client/design-system/typography.tsx';

export function Breadcrumb(props: BreadcrumbProps): ReactNode {
  return (
    <Box element={BoxElement.NAVIGATION} label={props.label} look={BoxLook.BREADCRUMB}>
      {props.trail.steps.map((step) => (
        <Fragment key={step.href}>
          <TextLink href={step.href}>{step.label}</TextLink>
          <Icon kind={IconKind.CHEVRON_RIGHT} />
        </Fragment>
      ))}
      <Text>{props.trail.current}</Text>
    </Box>
  );
}

export type BreadcrumbTrail = {
  current: string;
  steps: readonly BreadcrumbStep[];
};

type BreadcrumbStep = {
  href: string;
  label: string;
};

type BreadcrumbProps = {
  label: string;
  trail: BreadcrumbTrail;
};
