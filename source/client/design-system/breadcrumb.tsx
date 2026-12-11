import type { ReactNode } from 'react';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';

export function Breadcrumb(props: BreadcrumbProps): ReactNode {
  return (
    <>
      <a href={props.parentPath}>{props.parentLabel}</a>
      <Icon kind={IconKind.CHEVRON_RIGHT} />
      <span>{props.current}</span>
    </>
  );
}

type BreadcrumbProps = {
  current: string;
  parentLabel: string;
  parentPath: string;
};
