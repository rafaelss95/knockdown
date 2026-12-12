import type { ReactNode } from 'react';
import { Fragment } from 'react';
import { ChevronRightIcon } from '#source/client/design-system/icon';
import { TextLink } from '#source/client/design-system/text-link';
import { Text } from '#source/client/design-system/typography';
import '#source/client/design-system/breadcrumb.css';

export function Breadcrumb(props: BreadcrumbProps): ReactNode {
  return (
    <nav aria-label={props.label} className="breadcrumb">
      {props.trail.steps.map((step) => (
        <Fragment key={step.href}>
          <TextLink href={step.href}>{step.label}</TextLink>
          <ChevronRightIcon />
        </Fragment>
      ))}
      <Text>{props.trail.current}</Text>
    </nav>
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
