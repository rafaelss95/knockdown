import type { ReactNode } from 'react';
import { AccountMenu, MenuPlacement } from '#source/client/features/shell/account-menu.tsx';

export function PageHeader(props: PageHeaderProps): ReactNode {
  return (
    <header className="page-header" data-size={props.isCompact === true ? 'compact' : undefined}>
      {props.breadcrumb ? (
        <nav aria-label={props.title} className="breadcrumb">
          {props.breadcrumb}
        </nav>
      ) : null}
      <h1 className="page-title" id={props.titleId}>
        {props.title}
      </h1>
      {props.actions ? <div className="page-actions">{props.actions}</div> : null}
      <AccountMenu placement={MenuPlacement.PAGE} />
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
