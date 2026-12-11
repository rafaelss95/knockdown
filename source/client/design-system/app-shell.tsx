import type { ReactNode } from 'react';
import { BrandMark } from '#source/client/design-system/brand-mark.tsx';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
import { Text } from '#source/client/design-system/typography.tsx';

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
    <a aria-label={props.name} className="brand" href={props.href}>
      <BrandMark />
      <span className="brand-name">{props.name}</span>
    </a>
  );
}

export function OfflineBanner(props: OfflineBannerProps): ReactNode {
  return (
    <output className="offline-strip">
      <Icon kind={IconKind.WIFI_OFF} />
      <Text>{props.children}</Text>
    </output>
  );
}

export function TabBar(props: TabBarProps): ReactNode {
  return <div className="tab-bar">{props.children}</div>;
}

export function NavigationBar(props: NavigationBarProps): ReactNode {
  return (
    <nav aria-label={props.label} className={props.isTabBar ? 'tab-navigation' : 'app-navigation'}>
      {props.links.map((link) => (
        <a
          aria-current={link.isCurrent ? 'page' : undefined}
          className={props.isTabBar ? 'tab' : 'navigation-link'}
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
  href: string;
  isCurrent: boolean;
  label: string;
};

type AppShellProps = {
  appBar: ReactNode;
  banner: ReactNode;
  children: ReactNode;
  skipText: string;
  tabBar: ReactNode;
};

type AppBarProps = {
  end: ReactNode;
  start: ReactNode;
};

type BrandLinkProps = {
  href: string;
  name: string;
};

type OfflineBannerProps = {
  children: ReactNode;
};

type TabBarProps = {
  children: ReactNode;
};

type NavigationBarProps = {
  isTabBar: boolean;
  label: string;
  links: readonly NavigationLink[];
};
