import type { ReactNode } from 'react';
import type { Visit } from '#source/client/design-system/visit-place';
import { WifiOffIcon } from '#source/client/design-system/icon';
import { Text } from '#source/client/design-system/typography';
import '#source/client/design-system/app-shell.css';
import { useVisitPlace } from '#source/client/design-system/visit-place';

export function AppShell(props: AppShellProps): ReactNode {
  const { handleScroll, scroller } = useVisitPlace(props.visit);
  return (
    <div className="shell">
      <a className="skip-link" href="#content">
        {props.skipText}
      </a>
      {props.appBar}
      {props.banner}
      <div className="shell-scroll" onScroll={handleScroll} ref={scroller}>
        <main className="content" id="content" tabIndex={-1}>
          {props.children}
        </main>
      </div>
      {props.tabBar}
    </div>
  );
}

export function AppBar(props: AppBarProps): ReactNode {
  return (
    <header className="app-bar" data-part="app-bar">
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
      data-part="brand"
      href={props.href}
      onClick={(event) => {
        if (props.isCurrent === true) {
          event.preventDefault();
        }
      }}
    >
      {props.mark}
      <span className="brand-name" data-part="brand-name">
        {props.name}
      </span>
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
  return (
    <div className="tab-bar" data-part="tab-bar">
      {props.children}
    </div>
  );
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

type AppBarProps = { end: ReactNode; start: ReactNode };

type AppShellProps = {
  appBar: ReactNode;
  banner: ReactNode;
  children: ReactNode;
  skipText: string;
  tabBar: ReactNode;
  visit: Visit;
};

type BrandLinkProps = {
  href: string;
  isCurrent?: boolean | undefined;
  mark: ReactNode;
  name: string;
};

export type NavigationLink = { href: string; isCurrent: boolean; label: string };

type NavigationProps = {
  label: string;
  links: ReadonlyArray<NavigationLink>;
  look: NavigationLook;
};

type OfflineBannerProps = { children: ReactNode };

type TabBarProps = { children: ReactNode };
