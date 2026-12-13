import type { ReactNode } from 'react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useLocation, useMatch } from 'react-router';
import type { NavigationLink } from '#source/client/design-system/app-shell';
import { AccountProvider, initialsOf, useAccount, useAccountState } from '#source/client/account';
import { useOnline } from '#source/client/connection';
import { copy } from '#source/client/copy';
import { useCurrentGroupId } from '#source/client/current-group';
import {
  AppBar,
  AppShell,
  BrandLink,
  Navigation,
  NavigationLook,
  OfflineBanner,
  TabBar,
} from '#source/client/design-system/app-shell';
import {
  IconButton,
  IconButtonShape,
  IconLink,
  PendingAvatarTrigger,
  PendingSelectorTrigger,
} from '#source/client/design-system/button';
import { BookIcon, MoonIcon, SunIcon } from '#source/client/design-system/icon';
import { PageHeaderAccessory } from '#source/client/design-system/page-header';
import { useSmallScreen } from '#source/client/design-system/view-preference';
import { useCloseEveryDialog } from '#source/client/dialog-routing';
import { BrandMark } from '#source/client/features/common/brand-mark';
import { SessionExpiredPage } from '#source/client/features/common/failure-panel';
import { NotificationBell } from '#source/client/features/shell/notifications';
import {
  bidsPath,
  funnelPath,
  groupLotsPath,
  groupsPath,
  homePath,
  importPath,
  onboardingPath,
  vocabularyPath,
} from '#source/client/paths';
import { useSessionExpired, useSignedOut } from '#source/client/session';
import { chooseTheme, isDarkShown, toggledTheme, useCurrentTheme } from '#source/client/theme';

const AccountMenu = lazy(async () =>
  import('#source/client/features/shell/account-menu').then((module) => ({
    default: module.AccountMenu,
  })),
);
const GroupMenu = lazy(async () =>
  import('#source/client/features/shell/group-menu').then((module) => ({
    default: module.GroupMenu,
  })),
);

export function Shell(props: ShellProps): ReactNode {
  const account = useAccountState();
  const isOnboarding = useMatch(onboardingPath()) != null;
  const isSignedOut = useSignedOut();
  const isSessionExpired = useSessionExpired();
  const closeEveryDialog = useCloseEveryDialog();
  useEffect(() => {
    if (isSessionExpired) {
      closeEveryDialog();
    }
  }, [closeEveryDialog, isSessionExpired]);
  const showsNavigation = !isSignedOut && !isOnboarding;
  return (
    <AccountProvider value={account}>
      <AppShell
        appBar={showsNavigation ? <ShellBar /> : null}
        banner={<OfflineStrip />}
        skipText={copy.app.skipLink}
        tabBar={
          showsNavigation ? (
            <TabBar>
              <GroupNavigation look={NavigationLook.TAB_BAR} />
            </TabBar>
          ) : null
        }
      >
        {isSessionExpired ? (
          <SessionExpiredPage />
        ) : (
          <PageHeaderAccessory value={<ShellAccount />}>{props.children}</PageHeaderAccessory>
        )}
      </AppShell>
    </AccountProvider>
  );
}

function ShellBar(): ReactNode {
  const isSmallScreen = useSmallScreen();
  const groupId = useShellGroupId();
  const location = useLocation();
  const homeHref = groupId == null ? homePath() : groupLotsPath(groupId);
  return (
    <AppBar
      end={
        <>
          <ThemeToggle />
          {isSmallScreen ? null : (
            <IconLink href={vocabularyPath()} icon={BookIcon} label={copy.vocabulary.title} />
          )}
          <NotificationBell />
          <ShellAccount />
        </>
      }
      start={
        <>
          <BrandLink
            href={homeHref}
            isCurrent={location.pathname === homeHref}
            mark={<BrandMark />}
            name={copy.app.productName}
          />
          <GroupSelector />
          <GroupNavigation look={NavigationLook.HEADER} />
        </>
      }
    />
  );
}

function OfflineStrip(): ReactNode {
  const isOnline = useOnline();
  if (isOnline) {
    return null;
  }
  return <OfflineBanner>{copy.app.offlineText}</OfflineBanner>;
}

function useShellGroupId(): string | null {
  const groupMatch = useMatch('/groups/:groupId/*');
  const isOnLot = useMatch('/opportunities/*') != null;
  const screenGroupId = useCurrentGroupId();
  const groupId = groupMatch?.params.groupId ?? screenGroupId;
  const [lastGroupId, setLastGroupId] = useState(groupId);
  if (groupId != null && groupId !== lastGroupId) {
    setLastGroupId(groupId);
  }
  return groupId ?? (isOnLot ? lastGroupId : null);
}

function GroupNavigation(props: GroupNavigationProps): ReactNode {
  const groupId = useShellGroupId();
  const isOnList = useMatch('/groups/:groupId') != null;
  const isOnLot = useMatch('/opportunities/*') != null;
  const isOnNewLot = useMatch('/groups/:groupId/opportunities/new') != null;
  const isOnBoard = useMatch('/groups/:groupId/funnel') != null;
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
      label: copy.lot.title,
    },
    { href: pathFor(funnelPath), isCurrent: isOnBoard, label: copy.funnel.title },
    { href: pathFor(bidsPath), isCurrent: isOnBids, label: copy.bid.title },
  ];
  const groupsLink = { href: groupsPath(), isCurrent: isOnGroups, label: copy.group.title };
  return (
    <Navigation
      label={copy.app.navigation}
      links={
        groupId == null
          ? [groupsLink]
          : [
              ...links,
              groupsLink,
              { href: pathFor(importPath), isCurrent: isOnImport, label: copy.import.title },
            ]
      }
      look={props.look}
    />
  );
}

function GroupSelector(): ReactNode {
  const account = useAccount();
  const groupId = useShellGroupId();
  const [isOpenAtStart, setIsOpenAtStart] = useState(false);
  const groups = account.view?.groups ?? [];
  const current = groups.find((group) => group.id === groupId);
  if (groupId == null || current == null) {
    return null;
  }
  return (
    <Suspense
      fallback={
        <PendingSelectorTrigger
          label={current.name}
          onPress={() => {
            setIsOpenAtStart(true);
          }}
        />
      }
    >
      <GroupMenu currentId={groupId} isOpenAtStart={isOpenAtStart} />
    </Suspense>
  );
}

function ShellAccount(): ReactNode {
  const account = useAccount();
  const [isOpenAtStart, setIsOpenAtStart] = useState(false);
  const person = account.view?.person ?? null;
  return (
    <Suspense
      fallback={
        <PendingAvatarTrigger
          avatarText={person == null ? '' : initialsOf(person.displayName)}
          label={person?.displayName ?? copy.account.accessIdentity}
          onPress={() => {
            setIsOpenAtStart(true);
          }}
        />
      }
    >
      <AccountMenu isOpenAtStart={isOpenAtStart} />
    </Suspense>
  );
}

function ThemeToggle(): ReactNode {
  const theme = useCurrentTheme();
  return (
    <IconButton
      icon={isDarkShown(theme) ? SunIcon : MoonIcon}
      label={copy.theme.title}
      onClick={() => {
        chooseTheme(toggledTheme(theme));
      }}
      shape={IconButtonShape.SQUARE}
      tooltip={copy.theme.title}
    />
  );
}

type GroupNavigationProps = { look: NavigationLook };

type ShellProps = { children: ReactNode };
