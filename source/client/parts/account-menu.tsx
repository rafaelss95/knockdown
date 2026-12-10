import type { JSX } from '@solidjs/web';
import { Errored, For, Loading } from 'solid-js';
import { initialsOf, useAccount } from '#source/client/account.ts';
import { copy } from '#source/client/copy.ts';
import { useOutsideClick } from '#source/client/outside-click.ts';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import { signOutPath } from '#source/client/paths.ts';
import { chooseTheme, currentTheme, Theme } from '#source/client/theme.ts';

const themeChoices = [
  [Theme.SYSTEM, copy.themeDevice],
  [Theme.LIGHT, copy.themeLight],
  [Theme.DARK, copy.themeDark],
] as const;

export function AccountMenu(props: AccountMenuProps): JSX.Element {
  let menu: HTMLDetailsElement | null = null;
  const close = (): void => {
    menu?.removeAttribute('open');
  };
  useOutsideClick(() => menu, close);
  return (
    <details
      class="account-menu"
      data-placement={props.placement}
      ref={(element) => {
        menu = element;
      }}
    >
      <summary class="account-button">
        <Errored fallback={<span class="avatar" />}>
          <Loading fallback={<span class="avatar" />}>
            <AccountInitials />
          </Loading>
        </Errored>
      </summary>
      <div class="menu-panel account-panel">
        <Errored fallback={null}>
          <Loading fallback={null}>
            <AccountIdentity />
          </Loading>
        </Errored>
        <p class="account-source">{copy.accessIdentity}</p>
        <hr class="menu-divider" />
        <div aria-label={copy.theme} class="theme-choice" role="group">
          <span class="menu-label">{copy.theme}</span>
          <div class="segmented">
            <For each={themeChoices}>
              {([theme, label]) => (
                <button
                  aria-pressed={currentTheme() === theme ? 'true' : 'false'}
                  class="segment"
                  onClick={() => chooseTheme(theme)}
                  type="button"
                >
                  {label}
                </button>
              )}
            </For>
          </div>
        </div>
        <button aria-disabled="true" class="menu-item" data-example="true" type="button">
          <Icon kind={IconKind.BOOK} />
          {copy.vocabulary}
        </button>
        <hr class="menu-divider" />
        <a class="menu-item" href={signOutPath()}>
          <Icon kind={IconKind.LOG_OUT} />
          {copy.signOut}
        </a>
      </div>
    </details>
  );
}

function AccountInitials(): JSX.Element {
  const account = useAccount();
  return (
    <span class="avatar" title={account.view().person.displayName}>
      {initialsOf(account.view().person.displayName)}
    </span>
  );
}

function AccountIdentity(): JSX.Element {
  const account = useAccount();
  return (
    <div class="account-identity">
      <span class="avatar" data-size="large">
        {initialsOf(account.view().person.displayName)}
      </span>
      <div class="account-names">
        <p class="account-name">{account.view().person.displayName}</p>
        <p class="account-email">{account.view().person.email}</p>
      </div>
    </div>
  );
}

export enum MenuPlacement {
  BAR = 'bar',
  PAGE = 'page',
}

type AccountMenuProps = {
  placement: MenuPlacement;
};
