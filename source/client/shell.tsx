import type { JSX } from '@solidjs/web';
import { useMatch } from '@solidjs/router';
import { Errored, For, Loading, refresh, Show } from 'solid-js';
import { AccountContext, createAccount, useAccount } from '#source/client/account.ts';
import { copy } from '#source/client/copy.ts';
import { currentGroupId } from '#source/client/current-group.ts';
import { useOutsideClick } from '#source/client/outside-click.ts';
import { AccountMenu, MenuPlacement } from '#source/client/parts/account-menu.tsx';
import { BrandMark } from '#source/client/parts/brand-mark.tsx';
import { FailurePanel } from '#source/client/parts/failure-panel.tsx';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import {
  applicationBase,
  bidsPath,
  boardPath,
  groupLotsPath,
  groupsPath,
  homePath,
  importPath,
  membersPath,
  onboardingPath,
} from '#source/client/paths.ts';
import { isSignedOut } from '#source/client/session.ts';
import {
  chooseTheme,
  currentTheme,
  isDarkShown,
  shownTheme,
  toggledTheme,
} from '#source/client/theme.ts';

const SKELETON_ROW_COUNT = 5;
const SKELETON_COLUMN_COUNT = 4;

export function Shell(props: ShellProps): JSX.Element {
  const onboarding = useMatch(() => onboardingPath());
  const showsNavigation = (): boolean => !isSignedOut() && onboarding() == null;
  return (
    <AccountContext value={createAccount()}>
      <a class="skip-link" href="#content">
        {copy.skipLink}
      </a>
      <Show when={showsNavigation()}>
        <AppBar />
      </Show>
      <main class="content" id="content">
        <Errored fallback={(error, reset) => <FailurePanel error={error()} onRetry={reset} />}>
          <Loading
            fallback={
              <ScreenSkeleton
                columnCount={SKELETON_COLUMN_COUNT}
                rowCount={SKELETON_ROW_COUNT}
                variant={SkeletonVariant.TABLE}
              />
            }
          >
            {props.children}
          </Loading>
        </Errored>
      </main>
      <Show when={showsNavigation()}>
        <TabBar />
      </Show>
    </AccountContext>
  );
}

function AppBar(): JSX.Element {
  return (
    <header class="app-bar">
      <div class="app-bar-start">
        <a aria-label={copy.productName} class="brand" href={homePath()}>
          <BrandMark />
          <span class="brand-name">{copy.productName}</span>
        </a>
        <Navigation isTabBar={false} />
      </div>
      <div class="app-bar-end">
        <button
          aria-disabled="true"
          aria-label={copy.vocabulary}
          class="icon-action"
          data-example="true"
          title={copy.vocabulary}
          type="button"
        >
          <Icon kind={IconKind.HELP} />
        </button>
        <ThemeToggle />
        <AccountMenu placement={MenuPlacement.BAR} />
      </div>
    </header>
  );
}

function TabBar(): JSX.Element {
  return (
    <div class="tab-bar">
      <Navigation isTabBar />
    </div>
  );
}

function Navigation(props: NavigationProps): JSX.Element {
  const groupMatch = useMatch(() => `${applicationBase()}/groups/:groupId/*rest`);
  const screenGroupId = currentGroupId();
  const groupId = (): string | null => groupMatch()?.params.groupId ?? screenGroupId() ?? null;
  const listMatch = useMatch(() => `${applicationBase()}/groups/:groupId`);
  const lotMatch = useMatch(() => `${applicationBase()}/opportunities/*rest`);
  const showcaseMatch = useMatch(() => `${applicationBase()}/groups/:groupId/showcase`);
  const newLotMatch = useMatch(() => `${applicationBase()}/groups/:groupId/opportunities/new`);
  const boardMatch = useMatch(() => `${applicationBase()}/groups/:groupId/board`);
  const bidsMatch = useMatch(() => `${applicationBase()}/groups/:groupId/bids`);
  const importMatch = useMatch(() => `${applicationBase()}/groups/:groupId/import`);
  const membersMatch = useMatch(() => `${applicationBase()}/groups/:groupId/settings`);
  const groupsMatch = useMatch(() => `${applicationBase()}/groups`);
  const pathFor = (path: (id: string) => string): string => {
    const id = groupId();
    return id == null ? groupsPath() : path(id);
  };
  const isOnLots = (): boolean =>
    listMatch() != null || lotMatch() != null || showcaseMatch() != null || newLotMatch() != null;
  const isOnGroups = (): boolean => membersMatch() != null || groupsMatch() != null;
  const links = (): readonly NavigationLink[] => [
    { href: pathFor(groupLotsPath), isCurrent: isOnLots(), label: copy.lots },
    { href: pathFor(boardPath), isCurrent: boardMatch() != null, label: copy.triage },
    { href: pathFor(bidsPath), isCurrent: bidsMatch() != null, label: copy.bids },
  ];
  return (
    <nav aria-label={copy.navigation} class={props.isTabBar ? 'tab-navigation' : 'app-navigation'}>
      <For each={links()}>{(link) => <NavigationItem isTabBar={props.isTabBar} link={link} />}</For>
      <Show
        fallback={
          <NavigationItem
            isTabBar
            link={{ href: pathFor(membersPath), isCurrent: isOnGroups(), label: copy.groups }}
          />
        }
        when={!props.isTabBar}
      >
        <GroupsMenu groupId={groupId()} isCurrent={isOnGroups()} />
      </Show>
      <NavigationItem
        isTabBar={props.isTabBar}
        link={{ href: pathFor(importPath), isCurrent: importMatch() != null, label: copy.imports }}
      />
    </nav>
  );
}

function NavigationItem(props: NavigationItemProps): JSX.Element {
  return (
    <a
      aria-current={props.link.isCurrent ? 'page' : undefined}
      class={props.isTabBar ? 'tab' : 'navigation-link'}
      href={props.link.href}
    >
      {props.link.label}
    </a>
  );
}

function GroupsMenu(props: GroupsMenuProps): JSX.Element {
  const account = useAccount();
  let menu: HTMLDetailsElement | null = null;
  const close = (): void => {
    menu?.removeAttribute('open');
  };
  useOutsideClick(() => menu, close);
  return (
    <details
      class="groups-menu"
      onToggle={(event) => {
        if (event.currentTarget.open) {
          refresh(account.view);
        }
      }}
      ref={(element) => {
        menu = element;
      }}
    >
      <summary class="navigation-link" data-current={props.isCurrent ? 'true' : undefined}>
        {copy.groups}
      </summary>
      <div class="menu-panel groups-panel">
        <p class="menu-label">{copy.groups}</p>
        <Errored fallback={null}>
          <Loading fallback={null}>
            <GroupChoices groupId={props.groupId} onChoose={close} />
          </Loading>
        </Errored>
        <a class="group-choice" data-tone="quiet" href={groupsPath()} onClick={close}>
          <Icon kind={IconKind.PLUS} />
          {copy.joinOrCreateGroup}
        </a>
      </div>
    </details>
  );
}

function GroupChoices(props: GroupChoicesProps): JSX.Element {
  const account = useAccount();
  return (
    <For each={account.view().groups}>
      {(group) => (
        <a
          aria-current={group.id === props.groupId ? 'true' : undefined}
          class="group-choice"
          href={membersPath(group.id)}
          onClick={props.onChoose}
        >
          {group.name}
          <Show when={group.id === props.groupId}>
            <Icon kind={IconKind.CHECK} />
          </Show>
        </a>
      )}
    </For>
  );
}

function ThemeToggle(): JSX.Element {
  return (
    <button
      aria-label={copy.theme}
      class="icon-action"
      data-shape="square"
      onClick={() => chooseTheme(toggledTheme(shownTheme()))}
      title={copy.theme}
      type="button"
    >
      <Show fallback={<Icon kind={IconKind.MOON} />} when={isDarkShown(currentTheme())}>
        <Icon kind={IconKind.SUN} />
      </Show>
    </button>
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

type GroupChoicesProps = {
  groupId: string | null;
  onChoose: () => void;
};

type ShellProps = {
  children?: JSX.Element;
};
