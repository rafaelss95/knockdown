import type { ReactNode } from 'react';
import { createContext, useContext } from 'react';
import {
  Heading,
  HeadingLevel,
  TextSize,
  TextWeight,
} from '#source/client/design-system/typography.tsx';

const PageHeaderAccessoryContext = createContext<ReactNode>(null);
export const PageHeaderAccessory = PageHeaderAccessoryContext.Provider;

export function PageHeader(props: PageHeaderProps): ReactNode {
  const accessory = useContext(PageHeaderAccessoryContext);
  return (
    <header className="page-header" data-size={props.isCompact === true ? 'compact' : undefined}>
      {props.breadcrumb ? (
        <nav aria-label={props.title} className="breadcrumb">
          {props.breadcrumb}
        </nav>
      ) : null}
      <div className="page-title">
        <Heading
          id={props.titleId}
          level={HeadingLevel.ONE}
          size={TextSize.DISPLAY}
          weight={TextWeight.BOLD}
        >
          {props.title}
        </Heading>
      </div>
      {props.actions ? <div className="page-actions">{props.actions}</div> : null}
      {accessory}
      {props.subtitle ? <div className="page-subtitle">{props.subtitle}</div> : null}
      {props.details ? <div className="page-details">{props.details}</div> : null}
    </header>
  );
}

type PageHeaderProps = {
  actions?: ReactNode;
  breadcrumb?: ReactNode;
  details?: ReactNode;
  isCompact?: boolean;
  subtitle?: ReactNode;
  title: string;
  titleId?: string;
};
