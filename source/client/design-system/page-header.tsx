import type { ReactNode } from 'react';
import { createContext, useContext } from 'react';
import type { BreadcrumbTrail } from '#source/client/design-system/breadcrumb';
import { Breadcrumb } from '#source/client/design-system/breadcrumb';
import { HeaderArea, HeaderGrid, HeaderSlot } from '#source/client/design-system/header-grid';
import {
  Heading,
  HeadingLevel,
  TextSize,
  TextWeight,
} from '#source/client/design-system/typography';

const PageHeaderAccessoryContext = createContext<ReactNode>(null);
export const PageHeaderAccessory = PageHeaderAccessoryContext.Provider;

export function PageHeader(props: PageHeaderProps): ReactNode {
  const accessory = useContext(PageHeaderAccessoryContext);
  return (
    <HeaderGrid isCompact={props.isCompact}>
      {props.breadcrumb == null ? null : (
        <Breadcrumb label={props.title} trail={props.breadcrumb} />
      )}
      <HeaderSlot area={HeaderArea.TITLE}>
        <Heading
          id={props.titleId}
          level={HeadingLevel.ONE}
          size={TextSize.DISPLAY}
          weight={TextWeight.BOLD}
        >
          {props.title}
        </Heading>
      </HeaderSlot>
      {props.actions ? <HeaderSlot area={HeaderArea.ACTIONS}>{props.actions}</HeaderSlot> : null}
      {accessory}
      {props.subtitle ? <HeaderSlot area={HeaderArea.SUBTITLE}>{props.subtitle}</HeaderSlot> : null}
      {props.details ? <HeaderSlot area={HeaderArea.DETAILS}>{props.details}</HeaderSlot> : null}
    </HeaderGrid>
  );
}

type PageHeaderProps = {
  readonly actions?: ReactNode;
  readonly breadcrumb?: BreadcrumbTrail | undefined;
  readonly details?: ReactNode;
  readonly isCompact?: boolean;
  readonly subtitle?: ReactNode;
  readonly title: string;
  readonly titleId?: string;
};
