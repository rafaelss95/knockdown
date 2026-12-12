import type { ReactNode } from 'react';
import { useState } from 'react';
import type { GroupsView } from '#source/contract/api';
import { initialsOf, useAccount } from '#source/client/account';
import { renameMe } from '#source/client/api/people';
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { AvatarMenu } from '#source/client/design-system/avatar-menu';
import { FormDialog } from '#source/client/design-system/form-dialog';
import {
  BookIcon,
  FileIcon,
  LogOutIcon,
  PenIcon,
  ResetIcon,
} from '#source/client/design-system/icon';
import { IdentityCard } from '#source/client/design-system/menu';
import { SegmentedControl } from '#source/client/design-system/segmented-control';
import { Separator, SeparatorLook } from '#source/client/design-system/separator';
import { TextField } from '#source/client/design-system/text-field';
import { PopoverLink } from '#source/client/design-system/text-link';
import { useSmallScreen } from '#source/client/design-system/view-preference';
import { formText } from '#source/client/forms';
import { restartOnboarding } from '#source/client/onboarding';
import { onboardingPath, signOutPath, termsPath, vocabularyPath } from '#source/client/paths';
import { chooseTheme, Theme, useCurrentTheme } from '#source/client/theme';

const themeChoices = [
  { label: copy.theme.device, value: Theme.SYSTEM },
  { label: copy.theme.light, value: Theme.LIGHT },
  { label: copy.theme.dark, value: Theme.DARK },
] as const;

export function AccountMenu(): ReactNode {
  const account = useAccount();
  const person = account.view?.person ?? null;
  const theme = useCurrentTheme();
  const [isOpen, setIsOpen] = useState(false);
  const isSmallScreen = useSmallScreen();
  const close = (): void => setIsOpen(false);
  return (
    <AvatarMenu
      avatarText={person == null ? '' : initialsOf(person.displayName)}
      isOpen={isOpen}
      label={person?.displayName ?? copy.account.accessIdentity}
      onOpenChange={setIsOpen}
    >
      {person == null ? null : (
        <IdentityCard
          action={
            <NameDialog
              displayName={person.displayName}
              onClosed={close}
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
          note={copy.account.accessIdentity}
        />
      )}
      <Separator look={SeparatorLook.MENU} />
      <SegmentedControl
        label={copy.theme.title}
        onChange={chooseTheme}
        options={themeChoices}
        value={theme}
      />
      <Separator look={SeparatorLook.MENU} />
      {isSmallScreen ? (
        <PopoverLink href={vocabularyPath()} icon={BookIcon} onFollow={close}>
          {copy.vocabulary.title}
        </PopoverLink>
      ) : null}
      <PopoverLink
        href={onboardingPath()}
        icon={ResetIcon}
        onFollow={() => {
          restartOnboarding();
          close();
        }}
      >
        {copy.account.restartOnboarding}
      </PopoverLink>
      <PopoverLink href={termsPath()} icon={FileIcon} onFollow={close}>
        {copy.terms.title}
      </PopoverLink>
      <Separator look={SeparatorLook.MENU} />
      <PopoverLink href={signOutPath()} icon={LogOutIcon}>
        {copy.account.signOut}
      </PopoverLink>
    </AvatarMenu>
  );
}

function NameDialog(props: NameDialogProps): ReactNode {
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  return (
    <FormDialog
      doneText={copy.account.nameSaved}
      isSaving={isSaving}
      isTriggerIconOnly
      onClose={props.onClosed}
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
      route="display-name"
      submitLabel={copy.action.save}
      title={copy.account.yourName}
      triggerIcon={PenIcon}
      triggerLabel={copy.action.edit}
    >
      <TextField
        autoComplete="nickname"
        defaultValue={props.displayName}
        hint={copy.account.nameHint}
        isRequired
        label={copy.account.name}
        name="displayName"
      />
    </FormDialog>
  );
}

type NameDialogProps = {
  displayName: string;
  onClosed: () => void;
  onRenamed: (person: GroupsView['person']) => void;
};
