import type { ReactNode } from 'react';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
import { TextLink } from '#source/client/design-system/text-link.tsx';
import { Text } from '#source/client/design-system/typography.tsx';

export function Breadcrumb(props: BreadcrumbProps): ReactNode {
  return (
    <>
      <TextLink href={props.parentPath}>{props.parentLabel}</TextLink>
      <Icon kind={IconKind.CHEVRON_RIGHT} />
      <Text>{props.current}</Text>
    </>
  );
}

type BreadcrumbProps = {
  current: string;
  parentLabel: string;
  parentPath: string;
};
