import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import { useAccount } from '#source/client/account';
import { copy } from '#source/client/copy';
import { ArrowRightIcon } from '#source/client/design-system/icon';
import { Menu, MenuTriggerLook } from '#source/client/design-system/menu';
import { groupLotsPath, groupsPath } from '#source/client/paths';

const GROUP_PATH_PATTERN = /^\/groups\/[^/]+(\/.*)?$/u;

export function GroupMenu(props: GroupMenuProps): ReactNode {
  const account = useAccount();
  const location = useLocation();
  const groups = account.view?.groups ?? [];
  const current = groups.find((group) => group.id === props.currentId);
  if (current == null) {
    return null;
  }
  return (
    <Menu.Root
      isOpenAtStart={props.isOpenAtStart}
      label={current.name}
      look={MenuTriggerLook.SELECTOR}
      onOpenChange={(isOpen) => {
        if (isOpen) {
          account.reload();
        }
      }}
    >
      {groups.map((group) => (
        <Menu.Link
          href={switchedGroupPath(location.pathname, group.id)}
          isCurrent={group.id === props.currentId}
          key={group.id}
        >
          {group.name}
        </Menu.Link>
      ))}
      <Menu.Divider />
      <Menu.Link href={groupsPath()} isQuiet trailingIcon={ArrowRightIcon}>
        {copy.group.seeAll}
      </Menu.Link>
    </Menu.Root>
  );
}

function switchedGroupPath(pathname: string, groupId: string): string {
  const match = GROUP_PATH_PATTERN.exec(pathname);
  if (match == null) {
    return groupLotsPath(groupId);
  }
  const [, rest = ''] = match;
  return `/groups/${groupId}${rest}`;
}

type GroupMenuProps = { currentId: string; isOpenAtStart: boolean };
