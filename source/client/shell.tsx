import type { JSX } from "@solidjs/web";
import { useMatch } from "@solidjs/router";
import { createMemo, createSignal, Errored, For, Loading, Show } from "solid-js";
import { loadGroups } from "#source/client/api/groups.ts";
import { copy } from "#source/client/copy.ts";
import { currentGroupId } from "#source/client/current-group.ts";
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
  return (
    <>
      <a class="skip-link" href="#content">
        {copy.skipLink}
      </a>
      <header class="top">
        <a class="logo" href={homePath()}>
          <span class="logo-mark" />
          {copy.productName}
        </a>
        <Show when={!isSignedOut()}>
          <Navigation />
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

function Navigation(): JSX.Element {
  const match = useMatch(() => `${applicationBase()}/groups/:groupId/*rest`);
  const screenGroupId = currentGroupId();
  const groupId = (): string | null => match()?.params.groupId ?? screenGroupId() ?? null;
  return (
    <nav aria-label={copy.navigation} class="links">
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
  const isOnLots = (): boolean => listMatch() != null || lotMatch() != null;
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
