import type { JSX } from "@solidjs/web";
import { useMatch } from "@solidjs/router";
import { createMemo, createSignal, Errored, For, Loading, Show } from "solid-js";
import { loadGroups } from "#source/client/api/groups.ts";
import { copy } from "#source/client/copy.ts";
import { currentGroupId } from "#source/client/current-group.ts";
import { useOutsideClick } from "#source/client/outside-click.ts";
import { FailurePanel } from "#source/client/parts/failure-panel.tsx";
import {
  applicationBase,
  bidsPath,
  boardPath,
  groupLotsPath,
  groupsPath,
  homePath,
  importPath,
  membersPath,
} from "#source/client/paths.ts";
import { isSignedOut } from "#source/client/session.ts";
import { nextTheme, saveTheme, showTheme, shownTheme } from "#source/client/theme.ts";

export function Shell(props: ShellProps): JSX.Element {
  const [isMenuOpen, setMenuOpen] = createSignal(false);
  let header: HTMLElement | null = null;
  useOutsideClick(
    () => header,
    () => setMenuOpen(false),
  );
  return (
    <>
      <a class="skip-link" href="#content">
        {copy.skipLink}
      </a>
      <header
        class="top"
        ref={(element) => {
          header = element;
        }}
      >
        <a class="logo" href={homePath()}>
          <GavelMark />
          {copy.productName}
        </a>
        <Show when={!isSignedOut()}>
          <button
            aria-controls="main-navigation"
            aria-expanded={isMenuOpen() ? "true" : "false"}
            aria-label={copy.menu}
            class="icon-button menu-button"
            onClick={() => setMenuOpen(!isMenuOpen())}
            type="button"
          >
            <svg aria-hidden="true" class="menu-icon" viewBox="0 0 24 24">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <Navigation isOpen={isMenuOpen()} onNavigate={() => setMenuOpen(false)} />
        </Show>
        <ThemeButton />
      </header>
      <main class="content" id="content">
        <Errored fallback={(error, reset) => <FailurePanel error={error()} onRetry={reset} />}>
          <Loading fallback={<p class="muted">{copy.loading}</p>}>{props.children}</Loading>
        </Errored>
      </main>
    </>
  );
}

function Navigation(props: NavigationProps): JSX.Element {
  const match = useMatch(() => `${applicationBase()}/groups/:groupId/*rest`);
  const screenGroupId = currentGroupId();
  const groupId = (): string | null => match()?.params.groupId ?? screenGroupId() ?? null;
  return (
    <nav
      aria-label={copy.navigation}
      class="links"
      data-open={props.isOpen ? "true" : undefined}
      id="main-navigation"
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("a") != null) {
          props.onNavigate();
        }
      }}
    >
      <GroupMenu groupId={groupId()} />
      <Show when={groupId()}>{(id) => <GroupLinks groupId={id()} />}</Show>
    </nav>
  );
}

function GroupMenu(props: GroupMenuProps): JSX.Element {
  const [isOpen, setOpen] = createSignal(false);
  let menu: HTMLDetailsElement | null = null;
  const close = (): void => {
    menu?.removeAttribute("open");
  };
  useOutsideClick(() => menu, close);
  return (
    <details
      class="group-menu"
      onToggle={(event) => setOpen(event.currentTarget.open)}
      ref={(element) => {
        menu = element;
      }}
    >
      <summary>{copy.groups}</summary>
      <ul class="menu-list">
        <Show when={isOpen()}>
          <Loading fallback={<li class="muted">{copy.loading}</li>}>
            <GroupMenuItems groupId={props.groupId} onChoose={close} />
          </Loading>
        </Show>
        <Show when={props.groupId}>
          {(groupId) => (
            <li class="menu-divider">
              <a href={membersPath(groupId())} onClick={close}>
                {copy.groupSettings}
              </a>
            </li>
          )}
        </Show>
        <li>
          <a href={groupsPath()} onClick={close}>
            {copy.allGroups}
          </a>
        </li>
      </ul>
    </details>
  );
}

function GroupMenuItems(props: GroupMenuItemsProps): JSX.Element {
  const groups = createMemo(async () =>
    loadGroups().then(
      (view) => view.groups,
      () => [],
    ),
  );
  return (
    <For each={groups()}>
      {(group) => (
        <li>
          <a
            aria-current={group.id === props.groupId ? "true" : undefined}
            href={groupLotsPath(group.id)}
            onClick={props.onChoose}
          >
            {group.name}
          </a>
        </li>
      )}
    </For>
  );
}

function GroupLinks(props: GroupLinksProps): JSX.Element {
  const listMatch = useMatch(() => `${applicationBase()}/groups/:groupId`);
  const lotMatch = useMatch(() => `${applicationBase()}/opportunities/*rest`);
  const showcaseMatch = useMatch(() => `${applicationBase()}/groups/:groupId/showcase`);
  const isOnLots = (): boolean =>
    listMatch() != null || lotMatch() != null || showcaseMatch() != null;
  return (
    <>
      <a aria-current={isOnLots() ? "page" : undefined} href={groupLotsPath(props.groupId)}>
        {copy.lots}
      </a>
      <a href={boardPath(props.groupId)}>{copy.board}</a>
      <a href={bidsPath(props.groupId)}>{copy.bids}</a>
      <a href={importPath(props.groupId)}>{copy.import}</a>
    </>
  );
}

function GavelMark(): JSX.Element {
  return (
    <svg aria-hidden="true" class="logo-mark" viewBox="0 0 32 32">
      <rect class="gavel-block" height="4" rx="1.5" width="17" x="2" y="26" />
      <g class="gavel-swing">
        <g transform="rotate(-40 16 13)">
          <rect class="gavel-handle" height="16" rx="1.4" width="3" x="14.5" y="11" />
          <rect class="gavel-head" height="8" rx="2.2" width="16" x="8" y="4" />
          <rect class="gavel-band" height="10" rx="1.2" width="2.6" x="10.2" y="3" />
          <rect class="gavel-band" height="10" rx="1.2" width="2.6" x="19.2" y="3" />
        </g>
      </g>
    </svg>
  );
}

function ThemeButton(): JSX.Element {
  const changeTheme = (): void => {
    const next = nextTheme(shownTheme());
    showTheme(next);
    saveTheme(next);
  };
  return (
    <button
      aria-label={copy.theme}
      class="icon-button theme-button"
      onClick={changeTheme}
      type="button"
    >
      <svg aria-hidden="true" class="theme-icon" viewBox="0 0 24 24">
        <circle cx="12" cy="12" fill="none" r="9" stroke="currentColor" stroke-width="2" />
        <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
      </svg>
    </button>
  );
}

type NavigationProps = {
  isOpen: boolean;
  onNavigate: () => void;
};

type GroupMenuItemsProps = {
  groupId: string | null;
  onChoose: () => void;
};

type GroupMenuProps = {
  groupId: string | null;
};

type GroupLinksProps = {
  groupId: string;
};

type ShellProps = {
  children?: JSX.Element;
};
