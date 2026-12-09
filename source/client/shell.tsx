import type { JSX } from "@solidjs/web";
import { useMatch } from "@solidjs/router";
import { Errored, Loading, Show } from "solid-js";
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
  return (
    <nav class="links">
      <Show
        fallback={<a href={groupsPath()}>{copy.groups}</a>}
        when={match()?.params.groupId ?? screenGroupId()}
      >
        {(groupId) => <GroupLinks groupId={groupId()} />}
      </Show>
    </nav>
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
      <a href={membersPath(props.groupId)}>{copy.members}</a>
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

type GroupLinksProps = {
  groupId: string;
};

type ShellProps = {
  children?: JSX.Element;
};
