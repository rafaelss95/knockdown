import type { JSX } from "@solidjs/web";
import { useLocation, useNavigate } from "@solidjs/router";
import { createMemo, Errored, For, Loading } from "solid-js";
import { loadGroups } from "#source/client/api/groups.ts";
import { Skeleton, SkeletonVariant } from "#source/client/components/skeleton.tsx";
import { ToastRegion } from "#source/client/components/toast.tsx";
import { copy } from "#source/client/copy.ts";
import { chooseCurrentGroup, currentGroupId, storedGroupId } from "#source/client/current-group.ts";
import { useOutsideClick } from "#source/client/outside-click.ts";
import {
  bidsPath,
  boardPath,
  groupPath,
  groupsPath,
  homePath,
  importsPath,
  lotsPath,
} from "#source/client/paths.ts";
import { FailurePanel } from "#source/client/screens/failure.tsx";
import { nextTheme, saveTheme, showTheme, shownTheme } from "#source/client/theme.ts";

export function Shell(props: ShellProps): JSX.Element {
  const navigate = useNavigate();
  const choose = (id: string): void => {
    chooseCurrentGroup(id);
    navigate(lotsPath());
  };
  return (
    <>
      <a class="skip-link" href="#content">
        {copy.skipLink}
      </a>
      <div class="chrome">
        <header class="app-bar">
          <a class="brand" href={homePath()}>
            <span class="brand-mark">
              <svg aria-hidden="true" class="brand-hammer" viewBox="0 0 14 14">
                <path d="M11.025 9.669l.744 .306 .306 .744v.744l-.306 .743-.744 .307h-9.975l-.744-.307-.306-.743v-.744l.306-.744 .744-.306z" />
                <path d="M7.481 6.037l.7-.218 .7 .35 4.9 5.819 .219 .743-.35 .657-.131 .087-.7 .219-.7-.35-4.856-5.819-.263-.744 .35-.656z" />
                <path d="M7.131 .569l.875-.263 .875 .438 1.313 1.575 .306 .875-.481 .875-5.032 4.244-.918 .306-.832-.482-1.356-1.531-.262-.918 .437-.875z" />
                <path d="M2.1 4.025l.525-.131 .481 .218 2.756 3.282 .132 .525-.219 .481 .131-.131-.525 .175-.481-.263-2.756-3.237-.175-.525 .262-.481z" />
                <path d="M6.213 .613l.524-.175 .482 .262 2.712 3.238 .175 .525-.262 .481 .131-.088-.481 .175-.525-.262-2.713-3.282-.175-.525 .263-.481z" />
              </svg>
            </span>
            {copy.productName}
          </a>
          <GroupSelector onChoose={choose} />
          <ThemeButton />
        </header>
        <Navigation />
      </div>
      <main class="content" id="content">
        <Errored fallback={(error, reset) => <FailurePanel error={error()} onRetry={reset} />}>
          <Loading fallback={<Skeleton variant={SkeletonVariant.LIST} />}>{props.children}</Loading>
        </Errored>
      </main>
      <ToastRegion />
    </>
  );
}

function GroupSelector(props: GroupSelectorProps): JSX.Element {
  const groups = createMemo(async () =>
    loadGroups().then(
      (view) => view.groups,
      () => [],
    ),
  );
  let details: HTMLDetailsElement | null = null;
  const close = (): void => {
    details?.removeAttribute("open");
  };
  useOutsideClick(() => details, close);
  const current = createMemo(() => {
    const id = currentGroupId() ?? storedGroupId();
    return groups().find((group) => group.id === id) ?? groups()[0] ?? null;
  });
  return (
    <details
      class="group-selector"
      ref={(element) => {
        details = element;
      }}
    >
      <summary>{current()?.name ?? copy.groups}</summary>
      <ul class="group-menu">
        <Loading fallback={<li class="muted">{copy.loading}</li>}>
          <For each={groups()}>
            {(group) => (
              <li>
                <a
                  aria-current={group.id === current()?.id ? "true" : undefined}
                  href={lotsPath()}
                  onClick={(event) => {
                    event.preventDefault();
                    close();
                    props.onChoose(group.id);
                  }}
                >
                  {group.name}
                </a>
              </li>
            )}
          </For>
        </Loading>
        <li>
          <a href={groupPath()}>{copy.groupSettings}</a>
        </li>
        <li>
          <a href={groupsPath()}>{copy.myGroups}</a>
        </li>
      </ul>
    </details>
  );
}

function Navigation(): JSX.Element {
  const location = useLocation();
  const items = [
    { href: lotsPath(), label: copy.lots },
    { href: boardPath(), label: copy.triage },
    { href: bidsPath(), label: copy.bids },
    { href: groupsPath(), label: copy.myGroups },
    { href: importsPath(), label: copy.importations },
  ] as const;
  const isCurrent = (href: string): boolean => {
    const path = location.pathname;
    if (href === lotsPath()) {
      return path === "/" || path === lotsPath() || path.startsWith("/lotes/");
    }
    return path === href || path.startsWith(`${href}/`);
  };
  return (
    <nav aria-label={copy.navigation} class="tab-bar">
      <For each={items}>
        {(item) => (
          <a aria-current={isCurrent(item.href) ? "page" : undefined} class="tab" href={item.href}>
            {item.label}
          </a>
        )}
      </For>
    </nav>
  );
}

function ThemeButton(): JSX.Element {
  const change = (): void => {
    const next = nextTheme(shownTheme());
    showTheme(next);
    saveTheme(next);
  };
  return (
    <button aria-label={copy.theme} class="account-button" onClick={change} type="button">
      <svg aria-hidden="true" class="icon" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none" />
      </svg>
    </button>
  );
}

type GroupSelectorProps = {
  onChoose: (id: string) => void;
};

type ShellProps = {
  children?: JSX.Element;
};
