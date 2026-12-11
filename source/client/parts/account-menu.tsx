import type { ReactNode } from 'react';
import { Popover } from '@base-ui/react/popover';
import { useState } from 'react';
import { initialsOf, useAccount } from '#source/client/account.ts';
import { copy } from '#source/client/copy.ts';
import { restartOnboarding } from '#source/client/onboarding.ts';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import { onboardingPath, signOutPath, termsPath, vocabularyPath } from '#source/client/paths.ts';
import { chooseTheme, Theme, useCurrentTheme } from '#source/client/theme.ts';
import { usePhoneScreen } from '#source/client/view-preference.ts';

const POPUP_OFFSET_IN_PIXELS = 8;
const themeChoices = [
  { label: copy.themeDevice, theme: Theme.SYSTEM },
  { label: copy.themeLight, theme: Theme.LIGHT },
  { label: copy.themeDark, theme: Theme.DARK },
] as const;

export function AccountMenu(props: AccountMenuProps): ReactNode {
  const account = useAccount();
  const person = account.view?.person ?? null;
  const theme = useCurrentTheme();
  const [isOpen, setIsOpen] = useState(false);
  const isPhone = usePhoneScreen();
  return (
    <Popover.Root onOpenChange={setIsOpen} open={isOpen}>
      <Popover.Trigger
        aria-label={person?.displayName ?? copy.accessIdentity}
        className="account-button"
        data-placement={props.placement}
      >
        <span className="avatar">{person == null ? null : initialsOf(person.displayName)}</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          align="end"
          className="menu-positioner"
          sideOffset={POPUP_OFFSET_IN_PIXELS}
        >
          <Popover.Popup className="menu-panel account-panel">
            {person == null ? null : (
              <div className="account-identity">
                <span className="avatar" data-size="large">
                  {initialsOf(person.displayName)}
                </span>
                <div className="account-names">
                  <p className="account-name">{person.displayName}</p>
                  <p className="account-email">{person.email}</p>
                  <p className="account-source">{copy.accessIdentity}</p>
                </div>
              </div>
            )}
            <hr className="menu-divider" />
            <fieldset aria-label={copy.theme} className="theme-choice">
              <span className="menu-label">{copy.theme}</span>
              <div className="segmented">
                {themeChoices.map((choice) => (
                  <button
                    aria-pressed={theme === choice.theme}
                    className="segment"
                    key={choice.theme}
                    onClick={() => chooseTheme(choice.theme)}
                    type="button"
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <hr className="menu-divider" />
            {isPhone ? (
              <a className="menu-item" href={vocabularyPath()} onClick={() => setIsOpen(false)}>
                <Icon kind={IconKind.BOOK} />
                {copy.vocabulary}
              </a>
            ) : null}
            <a
              className="menu-item"
              href={onboardingPath()}
              onClick={() => {
                restartOnboarding();
                setIsOpen(false);
              }}
            >
              <Icon kind={IconKind.RESET} />
              {copy.restartOnboarding}
            </a>
            <a className="menu-item" href={termsPath()} onClick={() => setIsOpen(false)}>
              <Icon kind={IconKind.FILE} />
              {copy.terms}
            </a>
            <hr className="menu-divider" />
            <a className="menu-item" href={signOutPath()}>
              <Icon kind={IconKind.LOG_OUT} />
              {copy.signOut}
            </a>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

export enum MenuPlacement {
  BAR = 'bar',
  PAGE = 'page',
}

type AccountMenuProps = {
  placement: MenuPlacement;
};
