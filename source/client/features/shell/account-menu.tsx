import type { ReactNode } from 'react';
import { Popover } from '@base-ui/react/popover';
import { useState } from 'react';
import type { GroupsView } from '#source/contract/api.ts';
import { initialsOf, useAccount } from '#source/client/account.ts';
import { renameMe } from '#source/client/api/people.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { copy } from '#source/client/copy.ts';
import { TextField } from '#source/client/design-system/fields/text-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
import { SegmentedControl } from '#source/client/design-system/segmented-control.tsx';
import { usePhoneScreen } from '#source/client/design-system/view-preference.ts';
import { formText } from '#source/client/forms.ts';
import { restartOnboarding } from '#source/client/onboarding.ts';
import { onboardingPath, signOutPath, termsPath, vocabularyPath } from '#source/client/paths.ts';
import { chooseTheme, Theme, useCurrentTheme } from '#source/client/theme.ts';

const POPUP_OFFSET_IN_PIXELS = 8;
const themeChoices = [
  { label: copy.themeDevice, value: Theme.SYSTEM },
  { label: copy.themeLight, value: Theme.LIGHT },
  { label: copy.themeDark, value: Theme.DARK },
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
      <Popover.Portal keepMounted>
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
                <NameDialog
                  displayName={person.displayName}
                  onRenamed={(renamed) => {
                    if (account.view != null) {
                      account.show({ ...account.view, person: renamed });
                    }
                  }}
                />
              </div>
            )}
            <hr className="menu-divider" />
            <SegmentedControl
              label={copy.theme}
              onChange={chooseTheme}
              options={themeChoices}
              value={theme}
            />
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

function NameDialog(props: NameDialogProps): ReactNode {
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  return (
    <FormDialog
      doneText={copy.displayNameSaved}
      isSaving={isSaving}
      isTriggerIconOnly
      onSubmit={async (form) => {
        setIsSaving(true);
        try {
          const view = await renameMe({ displayName: formText(form, 'displayName') });
          props.onRenamed(view.person);
          setProblems([]);
          return true;
        } catch (error) {
          setProblems(problemsOf(error));
          return false;
        } finally {
          setIsSaving(false);
        }
      }}
      problems={problems}
      submitLabel={copy.save}
      title={copy.yourName}
      triggerIcon={IconKind.PEN}
      triggerLabel={copy.edit}
    >
      <TextField
        autoComplete="nickname"
        defaultValue={props.displayName}
        hint={copy.displayNameHint}
        isRequired
        label={copy.displayName}
        name="displayName"
      />
    </FormDialog>
  );
}

export enum MenuPlacement {
  BAR = 'bar',
  PAGE = 'page',
}

type AccountMenuProps = {
  placement: MenuPlacement;
};

type NameDialogProps = {
  displayName: string;
  onRenamed: (person: GroupsView['person']) => void;
};
