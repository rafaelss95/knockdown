import type { ReactNode } from 'react';
import { Menu } from '@base-ui/react/menu';
import { useLocation, useMatch } from 'react-router';
import { AccountProvider, useAccount, useAccountState } from '#source/client/account.ts';
import { useOnline } from '#source/client/connection.ts';
import { copy } from '#source/client/copy.ts';
import { useCurrentGroupId } from '#source/client/current-group.ts';
import { IconButton, IconButtonShape, IconLink } from '#source/client/design-system/button.tsx';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
import { PageHeaderAccessory } from '#source/client/design-system/page-header.tsx';
import { usePhoneScreen } from '#source/client/design-system/view-preference.ts';
import { AccountMenu, MenuPlacement } from '#source/client/features/shell/account-menu.tsx';
import { BrandMark } from '#source/client/features/shell/brand-mark.tsx';
import {
  bidsPath,
  boardPath,
  groupLotsPath,
  groupsPath,
  homePath,
  importPath,
  onboardingPath,
  vocabularyPath,
} from '#source/client/paths.ts';
import { useSignedOut } from '#source/client/session.ts';
import { chooseTheme, isDarkShown, toggledTheme, useCurrentTheme } from '#source/client/theme.ts';

const MENU_OFFSET_IN_PIXELS = 8;
const groupPathPattern = /^\/groups\/[^/]+(\/.*)?$/u;

export function Shell(props: ShellProps): ReactNode {
  const account = useAccountState();
  const isOnboarding = useMatch(onboardingPath()) != null;
  const isSignedOut = useSignedOut();
  const showsNavigation = !isSignedOut && !isOnboarding;
  return (
    <AccountProvider value={account}>
      <div className="shell">
        <a className="skip-link" href="#content">
          {copy.skipLink}
        </a>
        {showsNavigation ? <AppBar /> : null}
        <OfflineStrip />
        <div className="shell-scroll">
          <main className="content" id="content">
            <PageHeaderAccessory value={<AccountMenu placement={MenuPlacement.PAGE} />}>
              {props.children}
            </PageHeaderAccessory>
          </main>
        </div>
        {showsNavigation ? <TabBar /> : null}
      </div>
    </AccountProvider>
  );
}

function AppBar(): ReactNode {
  const isPhone = usePhoneScreen();
  const groupId = useShellGroupId();
  return (
    <header className="app-bar">
      <div className="app-bar-start">
        <a
          aria-label={copy.productName}
          className="brand"
          href={groupId == null ? homePath() : groupLotsPath(groupId)}
        >
          <BrandMark />
          <span className="brand-name">{copy.productName}</span>
        </a>
        <GroupSelector />
        <Navigation isTabBar={false} />
      </div>
      <div className="app-bar-end">
        <ThemeToggle />
        {isPhone ? null : (
          <IconLink href={vocabularyPath()} icon={IconKind.BOOK} label={copy.vocabulary} />
        )}
        <AccountMenu placement={MenuPlacement.BAR} />
      </div>
    </header>
  );
}

function OfflineStrip(): ReactNode {
  const isOnline = useOnline();
  if (isOnline) {
    return null;
  }
  return (
    <output className="offline-strip">
      <Icon kind={IconKind.WIFI_OFF} />
      {copy.offlineText}
    </output>
  );
}

function TabBar(): ReactNode {
  return (
    <div className="tab-bar">
      <Navigation isTabBar />
    </div>
  );
}

function useShellGroupId(): string | null {
  const groupMatch = useMatch('/groups/:groupId/*');
  const screenGroupId = useCurrentGroupId();
  return groupMatch?.params.groupId ?? screenGroupId;
}

function Navigation(props: NavigationProps): ReactNode {
  const groupId = useShellGroupId();
  const isOnList = useMatch('/groups/:groupId') != null;
  const isOnLot = useMatch('/opportunities/*') != null;
  const isOnNewLot = useMatch('/groups/:groupId/opportunities/new') != null;
  const isOnBoard = useMatch('/groups/:groupId/board') != null;
  const isOnBids = useMatch('/groups/:groupId/bids') != null;
  const isOnImport = useMatch('/groups/:groupId/import') != null;
  const isOnMembers = useMatch('/groups/:groupId/settings') != null;
  const isOnGroupList = useMatch('/groups') != null;
  const pathFor = (path: (id: string) => string): string =>
    groupId == null ? groupsPath() : path(groupId);
  const isOnGroups = isOnMembers || isOnGroupList;
  const links: readonly NavigationLink[] = [
    {
      href: pathFor(groupLotsPath),
      isCurrent: isOnList || isOnLot || isOnNewLot,
      label: copy.lots,
    },
    { href: pathFor(boardPath), isCurrent: isOnBoard, label: copy.triage },
    { href: pathFor(bidsPath), isCurrent: isOnBids, label: copy.bids },
  ];
  if (groupId == null) {
    return (
      <nav
        aria-label={copy.navigation}
        className={props.isTabBar ? 'tab-navigation' : 'app-navigation'}
      >
        <NavigationItem
          isTabBar={props.isTabBar}
          link={{ href: groupsPath(), isCurrent: isOnGroups, label: copy.myGroups }}
        />
      </nav>
    );
  }
  return (
    <nav
      aria-label={copy.navigation}
      className={props.isTabBar ? 'tab-navigation' : 'app-navigation'}
    >
      {links.map((link) => (
        <NavigationItem isTabBar={props.isTabBar} key={link.label} link={link} />
      ))}
      <NavigationItem
        isTabBar={props.isTabBar}
        link={{ href: groupsPath(), isCurrent: isOnGroups, label: copy.myGroups }}
      />
      <NavigationItem
        isTabBar={props.isTabBar}
        link={{ href: pathFor(importPath), isCurrent: isOnImport, label: copy.imports }}
      />
    </nav>
  );
}

function NavigationItem(props: NavigationItemProps): ReactNode {
  return (
    <a
      aria-current={props.link.isCurrent ? 'page' : undefined}
      className={props.isTabBar ? 'tab' : 'navigation-link'}
      href={props.link.href}
    >
      {props.link.label}
    </a>
  );
}

function GroupSelector(): ReactNode {
  const account = useAccount();
  const groupId = useShellGroupId();
  const location = useLocation();
  const groups = account.view?.groups ?? [];
  const current = groups.find((group) => group.id === groupId);
  if (groupId == null || current == null) {
    return null;
  }
  return (
    <Menu.Root
      onOpenChange={(isOpen) => {
        if (isOpen) {
          account.reload();
        }
      }}
    >
      <Menu.Trigger className="group-selector">
        <span className="group-selector-name">{current.name}</span>
        <Icon kind={IconKind.CHEVRON_DOWN} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          align="start"
          className="menu-positioner"
          sideOffset={MENU_OFFSET_IN_PIXELS}
        >
          <Menu.Popup className="menu-panel groups-panel">
            {groups.map((group) => (
              <Menu.LinkItem
                aria-current={group.id === groupId ? 'true' : undefined}
                className="group-choice"
                closeOnClick
                href={switchedGroupPath(location.pathname, group.id)}
                key={group.id}
              >
                {group.name}
                {group.id === groupId ? <Icon kind={IconKind.CHECK} /> : null}
              </Menu.LinkItem>
            ))}
            <Menu.Separator className="menu-divider" />
            <Menu.LinkItem
              className="group-choice"
              closeOnClick
              data-tone="quiet"
              href={groupsPath()}
            >
              {copy.seeAllGroups}
              <Icon kind={IconKind.ARROW_RIGHT} />
            </Menu.LinkItem>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function switchedGroupPath(pathname: string, groupId: string): string {
  const match = groupPathPattern.exec(pathname);
  if (match == null) {
    return groupLotsPath(groupId);
  }
  const [, rest = ''] = match;
  return `/groups/${groupId}${rest}`;
}

function ThemeToggle(): ReactNode {
  const theme = useCurrentTheme();
  return (
    <IconButton
      icon={isDarkShown(theme) ? IconKind.SUN : IconKind.MOON}
      label={copy.theme}
      onClick={() => chooseTheme(toggledTheme(theme))}
      shape={IconButtonShape.SQUARE}
      tooltip={copy.theme}
    />
  );
}

type NavigationLink = {
  href: string;
  isCurrent: boolean;
  label: string;
};

type NavigationProps = {
  isTabBar: boolean;
};

type NavigationItemProps = {
  isTabBar: boolean;
  link: NavigationLink;
};

type ShellProps = {
  children: ReactNode;
};
