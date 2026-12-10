import type { ReactNode } from 'react';
import { Menu } from '@base-ui/react/menu';
import { useMatch } from 'react-router';
import { AccountProvider, useAccount, useAccountState } from '#source/client/account.ts';
import { copy } from '#source/client/copy.ts';
import { useCurrentGroupId } from '#source/client/current-group.ts';
import { AccountMenu, MenuPlacement } from '#source/client/parts/account-menu.tsx';
import { BrandMark } from '#source/client/parts/brand-mark.tsx';
import { IconButton, IconButtonShape } from '#source/client/parts/button.tsx';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import {
  bidsPath,
  boardPath,
  groupLotsPath,
  groupsPath,
  homePath,
  importPath,
  membersPath,
  onboardingPath,
} from '#source/client/paths.ts';
import { useSignedOut } from '#source/client/session.ts';
import { chooseTheme, isDarkShown, toggledTheme, useCurrentTheme } from '#source/client/theme.ts';

const MENU_OFFSET_IN_PIXELS = 8;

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
        <div className="shell-scroll">
          <main className="content" id="content">
            {props.children}
          </main>
        </div>
        {showsNavigation ? <TabBar /> : null}
      </div>
    </AccountProvider>
  );
}

function AppBar(): ReactNode {
  return (
    <header className="app-bar">
      <div className="app-bar-start">
        <a aria-label={copy.productName} className="brand" href={homePath()}>
          <BrandMark />
          <span className="brand-name">{copy.productName}</span>
        </a>
        <Navigation isTabBar={false} />
      </div>
      <div className="app-bar-end">
        <ThemeToggle />
        <IconButton
          icon={IconKind.BOOK}
          isExample
          label={copy.vocabulary}
          shape={IconButtonShape.ROUNDED}
          tooltip={copy.vocabulary}
        />
        <AccountMenu placement={MenuPlacement.BAR} />
      </div>
    </header>
  );
}

function TabBar(): ReactNode {
  return (
    <div className="tab-bar">
      <Navigation isTabBar />
    </div>
  );
}

function Navigation(props: NavigationProps): ReactNode {
  const groupMatch = useMatch('/groups/:groupId/*');
  const screenGroupId = useCurrentGroupId();
  const groupId = groupMatch?.params.groupId ?? screenGroupId;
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
          link={{ href: groupsPath(), isCurrent: isOnGroups, label: copy.groups }}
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
      {props.isTabBar ? (
        <NavigationItem
          isTabBar
          link={{ href: pathFor(membersPath), isCurrent: isOnGroups, label: copy.groups }}
        />
      ) : (
        <GroupsMenu groupId={groupId} isCurrent={isOnGroups} />
      )}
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

function GroupsMenu(props: GroupsMenuProps): ReactNode {
  const account = useAccount();
  return (
    <Menu.Root
      onOpenChange={(isOpen) => {
        if (isOpen) {
          account.reload();
        }
      }}
    >
      <Menu.Trigger className="navigation-link" data-current={props.isCurrent ? 'true' : undefined}>
        {copy.groups}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          align="start"
          className="menu-positioner"
          sideOffset={MENU_OFFSET_IN_PIXELS}
        >
          <Menu.Popup className="menu-panel groups-panel">
            <Menu.Group>
              <Menu.GroupLabel className="menu-label">{copy.myGroups}</Menu.GroupLabel>
              {(account.view?.groups ?? []).map((group) => (
                <Menu.LinkItem
                  aria-current={group.id === props.groupId ? 'true' : undefined}
                  className="group-choice"
                  closeOnClick
                  href={membersPath(group.id)}
                  key={group.id}
                >
                  {group.name}
                  {group.id === props.groupId ? <Icon kind={IconKind.CHECK} /> : null}
                </Menu.LinkItem>
              ))}
            </Menu.Group>
            <Menu.LinkItem
              className="group-choice"
              closeOnClick
              data-tone="quiet"
              href={groupsPath()}
            >
              <Icon kind={IconKind.ARROW_RIGHT} />
              {copy.seeAllGroups}
            </Menu.LinkItem>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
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

type GroupsMenuProps = {
  groupId: string | null;
  isCurrent: boolean;
};

type ShellProps = {
  children: ReactNode;
};
