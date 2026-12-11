import type { ReactNode } from 'react';
import { useState } from 'react';
import type { GroupsView } from '#source/contract/api.ts';
import { initialsOf, useAccount } from '#source/client/account.ts';
import { renameMe } from '#source/client/api/people.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { copy } from '#source/client/copy.ts';
import {
  AvatarMenu,
  IdentityCard,
  PopoverDivider,
  PopoverLink,
} from '#source/client/design-system/avatar-menu.tsx';
import { TextField } from '#source/client/design-system/fields/text-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { SegmentedControl } from '#source/client/design-system/segmented-control.tsx';
import { usePhoneScreen } from '#source/client/design-system/view-preference.ts';
import { formText } from '#source/client/forms.ts';
import { restartOnboarding } from '#source/client/onboarding.ts';
import { onboardingPath, signOutPath, termsPath, vocabularyPath } from '#source/client/paths.ts';
import { chooseTheme, Theme, useCurrentTheme } from '#source/client/theme.ts';

const themeChoices = [
  { label: copy.themeDevice, value: Theme.SYSTEM },
  { label: copy.themeLight, value: Theme.LIGHT },
  { label: copy.themeDark, value: Theme.DARK },
] as const;

export function AccountMenu(): ReactNode {
  const account = useAccount();
  const person = account.view?.person ?? null;
  const theme = useCurrentTheme();
  const [isOpen, setIsOpen] = useState(false);
  const isPhone = usePhoneScreen();
  const close = (): void => setIsOpen(false);
  return (
    <AvatarMenu
      avatarText={person == null ? '' : initialsOf(person.displayName)}
      isOpen={isOpen}
      label={person?.displayName ?? copy.accessIdentity}
      onOpenChange={setIsOpen}
    >
      {person == null ? null : (
        <IdentityCard
          action={
            <NameDialog
              displayName={person.displayName}
              onRenamed={(renamed) => {
                if (account.view != null) {
                  account.show({ ...account.view, person: renamed });
                }
              }}
            />
          }
          avatarText={initialsOf(person.displayName)}
          detail={person.email}
          name={person.displayName}
          note={copy.accessIdentity}
        />
      )}
      <PopoverDivider />
      <SegmentedControl
        label={copy.theme}
        onChange={chooseTheme}
        options={themeChoices}
        value={theme}
      />
      <PopoverDivider />
      {isPhone ? (
        <PopoverLink href={vocabularyPath()} icon={IconKind.BOOK} onFollow={close}>
          {copy.vocabulary}
        </PopoverLink>
      ) : null}
      <PopoverLink
        href={onboardingPath()}
        icon={IconKind.RESET}
        onFollow={() => {
          restartOnboarding();
          close();
        }}
      >
        {copy.restartOnboarding}
      </PopoverLink>
      <PopoverLink href={termsPath()} icon={IconKind.FILE} onFollow={close}>
        {copy.terms}
      </PopoverLink>
      <PopoverDivider />
      <PopoverLink href={signOutPath()} icon={IconKind.LOG_OUT}>
        {copy.signOut}
      </PopoverLink>
    </AvatarMenu>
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

type NameDialogProps = {
  displayName: string;
  onRenamed: (person: GroupsView['person']) => void;
};
