import type { ReactNode } from 'react';
import { lazy, Suspense, useState } from 'react';
import type { GroupsView } from '#source/contract/api';
import { initialsOf, useAccount } from '#source/client/account';
import { copy } from '#source/client/copy';
import { AvatarMenu } from '#source/client/design-system/avatar-menu';
import { Divider, DividerLook } from '#source/client/design-system/divider';
import {
  BookIcon,
  FileIcon,
  LogOutIcon,
  PenIcon,
  ResetIcon,
  TrashIcon,
  UsersIcon,
} from '#source/client/design-system/icon';
import { IdentityCard } from '#source/client/design-system/menu';
import { PendingDialogTrigger } from '#source/client/design-system/pending-dialog-trigger';
import { SegmentedControl } from '#source/client/design-system/segmented-control';
import { PopoverLink } from '#source/client/design-system/text-link';
import { useSmallScreen } from '#source/client/design-system/view-preference';
import { restartOnboarding } from '#source/client/onboarding';
import {
  accessPath,
  accountDeletionPath,
  onboardingPath,
  signOutPath,
  termsPath,
  vocabularyPath,
} from '#source/client/paths';
import { chooseTheme, Theme, useCurrentTheme } from '#source/client/theme';
import { WindowName } from '#source/contract/app-addresses';

const NameDialog = lazy(async () => {
  const [module] = await Promise.all([
    import('#source/client/features/shell/name-dialog'),
    import('#source/client/features/shell/name-fields'),
  ]);
  return { default: module.NameDialog };
});
const themeChoices = [
  { label: copy.theme.device, value: Theme.SYSTEM },
  { label: copy.theme.light, value: Theme.LIGHT },
  { label: copy.theme.dark, value: Theme.DARK },
] as const;

export function AccountMenu(props: AccountMenuProps): ReactNode {
  const account = useAccount();
  const person = account.view?.person ?? null;
  const theme = useCurrentTheme();
  const [isOpen, setIsOpen] = useState(props.isOpenAtStart);
  const close = (): void => {
    setIsOpen(false);
  };
  return (
    <AvatarMenu
      avatarText={person == null ? '' : initialsOf(person.displayName)}
      isOpen={isOpen}
      label={person?.displayName ?? copy.account.accessIdentity}
      onOpenChange={setIsOpen}
    >
      {person == null ? null : <PersonCard onClosed={close} person={person} />}
      <Divider look={DividerLook.MENU} />
      <SegmentedControl
        label={copy.theme.title}
        onChange={chooseTheme}
        options={themeChoices}
        value={theme}
      />
      <Divider look={DividerLook.MENU} />
      <MenuLinks onFollow={close} />
    </AvatarMenu>
  );
}

function PersonCard({ onClosed, person }: PersonCardProps): ReactNode {
  const account = useAccount();
  return (
    <IdentityCard
      action={
        <Suspense
          fallback={
            <PendingDialogTrigger
              icon={PenIcon}
              label={copy.action.edit}
              route={WindowName.DISPLAY_NAME}
            />
          }
        >
          <NameDialog
            displayName={person.displayName}
            onClosed={onClosed}
            onRenamed={(renamed) => {
              if (account.view != null) {
                account.show({ ...account.view, person: renamed });
              }
            }}
            route={WindowName.DISPLAY_NAME}
          />
        </Suspense>
      }
      avatarText={initialsOf(person.displayName)}
      detail={person.email}
      name={person.displayName}
      note={copy.account.accessIdentity}
    />
  );
}

function MenuLinks({ onFollow }: MenuLinksProps): ReactNode {
  const account = useAccount();
  const isSmallScreen = useSmallScreen();
  return (
    <>
      {account.view?.canManageAccess === true ? (
        <PopoverLink href={accessPath()} icon={UsersIcon} onFollow={onFollow}>
          {copy.access.title}
        </PopoverLink>
      ) : null}
      {isSmallScreen ? (
        <PopoverLink href={vocabularyPath()} icon={BookIcon} onFollow={onFollow}>
          {copy.vocabulary.title}
        </PopoverLink>
      ) : null}
      <PopoverLink
        href={onboardingPath()}
        icon={ResetIcon}
        onFollow={() => {
          restartOnboarding();
          onFollow();
        }}
      >
        {copy.account.restartOnboarding}
      </PopoverLink>
      <PopoverLink href={termsPath()} icon={FileIcon} onFollow={onFollow}>
        {copy.terms.title}
      </PopoverLink>
      <PopoverLink href={accountDeletionPath()} icon={TrashIcon} onFollow={onFollow}>
        {copy.account.deleteAccount}
      </PopoverLink>
      <Divider look={DividerLook.MENU} />
      <PopoverLink href={signOutPath()} icon={LogOutIcon}>
        {copy.account.signOut}
      </PopoverLink>
    </>
  );
}

type AccountMenuProps = { isOpenAtStart: boolean };

type MenuLinksProps = { onFollow: () => void };

type PersonCardProps = { onClosed: () => void; person: GroupsView['person'] };
