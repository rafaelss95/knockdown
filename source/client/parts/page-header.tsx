import type { JSX } from '@solidjs/web';
import { Show } from 'solid-js';
import { AccountMenu, MenuPlacement } from '#source/client/parts/account-menu.tsx';

export function PageHeader(props: PageHeaderProps): JSX.Element {
  return (
    <header class="page-header" data-size={props.isCompact === true ? 'compact' : undefined}>
      <Show when={props.breadcrumb}>
        <nav aria-label={props.title} class="breadcrumb">
          {props.breadcrumb}
        </nav>
      </Show>
      <h1 class="page-title" id={props.titleId}>
        {props.title}
      </h1>
      <Show when={props.actions}>
        <div class="page-actions">{props.actions}</div>
      </Show>
      <AccountMenu placement={MenuPlacement.PAGE} />
      <Show when={props.subtitle}>
        <div class="page-subtitle">{props.subtitle}</div>
      </Show>
      <Show when={props.details}>
        <div class="page-details">{props.details}</div>
      </Show>
    </header>
  );
}

type PageHeaderProps = {
  actions?: JSX.Element;
  breadcrumb?: JSX.Element;
  details?: JSX.Element;
  isCompact?: boolean;
  subtitle?: JSX.Element;
  title: string;
  titleId?: string;
};
