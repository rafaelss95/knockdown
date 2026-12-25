import type { ReactNode } from 'react';
import type { BreadcrumbTrail } from '#source/client/design-system/breadcrumb';
import { Breadcrumb } from '#source/client/design-system/breadcrumb';
import { HeaderArea, HeaderGrid } from '#source/client/design-system/header-grid';
import {
  Heading,
  HeadingLevel,
  TextSize,
  TextWeight,
} from '#source/client/design-system/typography';

export function PageHeader(props: PageHeaderProps): ReactNode {
  return (
    <HeaderGrid.Root isCompact={props.isCompact}>
      {props.breadcrumb == null ? null : (
        <Breadcrumb label={props.title} trail={props.breadcrumb} />
      )}
      <HeaderGrid.Slot area={HeaderArea.TITLE}>
        <Heading level={HeadingLevel.ONE} size={TextSize.DISPLAY} weight={TextWeight.BOLD}>
          {props.title}
        </Heading>
      </HeaderGrid.Slot>
      {props.actions == null ? null : (
        <HeaderGrid.Slot area={HeaderArea.ACTIONS}>{props.actions}</HeaderGrid.Slot>
      )}
      {props.subtitle == null ? null : (
        <HeaderGrid.Slot area={HeaderArea.SUBTITLE}>{props.subtitle}</HeaderGrid.Slot>
      )}
      {props.details == null ? null : (
        <HeaderGrid.Slot area={HeaderArea.DETAILS}>{props.details}</HeaderGrid.Slot>
      )}
    </HeaderGrid.Root>
  );
}

type PageHeaderProps = {
  actions?: ReactNode;
  breadcrumb?: BreadcrumbTrail | undefined;
  details?: ReactNode;
  isCompact?: boolean;
  subtitle?: ReactNode;
  title: string;
};
