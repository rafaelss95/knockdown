import type { ReactNode } from 'react';
import { WifiOffIcon } from '#source/client/design-system/icon';
import { Text } from '#source/client/design-system/typography';
import '#source/client/design-system/app-shell.css';

export function AppShell(props: AppShellProps): ReactNode {
  return (
    <div className="shell">
      <a className="skip-link" href="#content">
        {props.skipText}
      </a>
      {props.appBar}
      {props.banner}
      <div className="shell-scroll">
        <main className="content" id="content">
          {props.children}
        </main>
      </div>
      {props.tabBar}
    </div>
  );
}

export function AppBar(props: AppBarProps): ReactNode {
  return (
    <header className="app-bar">
      <div className="app-bar-start">{props.start}</div>
      <div className="app-bar-end">{props.end}</div>
    </header>
  );
}

export function BrandLink(props: BrandLinkProps): ReactNode {
  return (
    <a
      aria-current={props.isCurrent === true ? 'page' : undefined}
      aria-label={props.name}
      className="brand"
      href={props.href}
      onClick={(event) => {
        if (props.isCurrent === true) {
          event.preventDefault();
        }
      }}
    >
      {props.mark}
      <span className="brand-name">{props.name}</span>
    </a>
  );
}

export function OfflineBanner(props: OfflineBannerProps): ReactNode {
  return (
    <output className="offline-strip">
      <WifiOffIcon />
      <Text>{props.children}</Text>
    </output>
  );
}

export function TabBar(props: TabBarProps): ReactNode {
  return <div className="tab-bar">{props.children}</div>;
}

export enum NavigationLook {
  HEADER = 'header',
  TAB_BAR = 'tab-bar',
}

export function Navigation(props: NavigationProps): ReactNode {
  const isTabBar = props.look === NavigationLook.TAB_BAR;
  return (
    <nav aria-label={props.label} className={isTabBar ? 'tab-navigation' : 'app-navigation'}>
      {props.links.map((link) => (
        <a
          aria-current={link.isCurrent ? 'page' : undefined}
          className={isTabBar ? 'tab' : 'navigation-link'}
          href={link.href}
          key={link.label}
        >
          {link.label}
        </a>
      ))}
    </nav>
  );
}

export type NavigationLink = {
  readonly href: string;
  readonly isCurrent: boolean;
  readonly label: string;
};

type AppShellProps = {
  readonly appBar: ReactNode;
  readonly banner: ReactNode;
  readonly children: ReactNode;
  readonly skipText: string;
  readonly tabBar: ReactNode;
};

type AppBarProps = { readonly end: ReactNode; readonly start: ReactNode };

type BrandLinkProps = {
  readonly href: string;
  readonly isCurrent?: boolean | undefined;
  readonly mark: ReactNode;
  readonly name: string;
};

type NavigationProps = {
  readonly label: string;
  readonly links: readonly NavigationLink[];
  readonly look: NavigationLook;
};

type OfflineBannerProps = { readonly children: ReactNode };

type TabBarProps = { readonly children: ReactNode };
